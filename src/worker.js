import { getPack } from './config.js';
import { solveSecretSanta } from './solver.js';
import { aiRoute } from './ai-instructions.js';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function errorJson(message, status = 400) {
  return json({ error: message }, status);
}

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPin(roomCode, name, pin) {
  return sha256Hex(`${roomCode.toUpperCase()}::${name.trim().toLowerCase()}::${pin}`);
}

async function signToken(payload, secret) {
  const data = btoa(JSON.stringify(payload));
  const sig = await sha256Hex(`${data}.${secret}`);
  return `${data}.${sig}`;
}

async function verifyToken(token, secret) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = await sha256Hex(`${data}.${secret}`);
  if (sig !== expected) return null;
  try {
    return JSON.parse(atob(data));
  } catch {
    return null;
  }
}

function generateRoomCode(prefixes) {
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(10 + Math.random() * 90);
  return `${prefix}${num}`;
}

function sanitizeParticipant(row) {
  return {
    id: row.id,
    name: row.name,
    character_id: row.character_id,
    wishlist: row.wishlist || '',
    partner_id: row.partner_id ?? null,
    solo_confirmed: Boolean(row.solo_confirmed)
  };
}

function evaluateReadiness(participants) {
  if (participants.length < 3) {
    return {
      ready: false,
      reason: `Need at least 3 participants to draw (currently ${participants.length}).`
    };
  }

  const pending = participants.filter((p) => p.partner_id == null && !p.solo_confirmed);
  if (pending.length > 0) {
    const names = pending.map((p) => p.name).join(', ');
    return {
      ready: false,
      reason: `Waiting for partner designation (or solo confirmation) from: ${names}.`
    };
  }

  try {
    solveSecretSanta(participants);
    return { ready: true, reason: null };
  } catch (err) {
    return { ready: false, reason: err.message };
  }
}

async function getAuthenticatedParticipant(request, env, roomCode) {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const payload = await verifyToken(token, env.SESSION_SECRET);
  if (!payload || payload.roomCode !== roomCode) {
    return null;
  }

  const participant = await env.DB.prepare(
    'SELECT * FROM participants WHERE id = ? AND room_code = ?'
  )
    .bind(payload.participantId, roomCode)
    .first();

  return participant || null;
}

export async function handleApiRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const secret = env.SESSION_SECRET;
  if (!secret) {
    return errorJson('Server is missing SESSION_SECRET. See the README.', 500);
  }
  const pack = getPack(env);

  // GET /api/config (Site Text And Characters For The Front End)
  if (method === 'GET' && path === '/api/config') {
    return json({ pack: pack.id, text: pack.text, voiceLang: pack.voiceLang, characters: pack.characters });
  }

  // GET /api/characters
  if (method === 'GET' && path === '/api/characters') {
    return json({ characters: pack.characters });
  }

  // POST /api/rooms
  if (method === 'POST' && path === '/api/rooms') {
    let body;
    try {
      body = await request.json();
    } catch {
      return errorJson('Invalid JSON body.');
    }

    const name = (body?.name || '').trim();
    const budget = (body?.budget || '').trim().slice(0, 60);
    if (!name || name.length > 80) {
      return errorJson('Please enter a group name (1-80 characters).');
    }

    let code = generateRoomCode(pack.roomCodeWords);
    for (let i = 0; i < 5; i++) {
      const existing = await env.DB.prepare('SELECT code FROM rooms WHERE code = ?')
        .bind(code)
        .first();
      if (!existing) break;
      code = generateRoomCode(pack.roomCodeWords);
    }

    await env.DB.prepare('INSERT INTO rooms (code, name, budget) VALUES (?, ?, ?)')
      .bind(code, name, budget)
      .run();

    const room = await env.DB.prepare('SELECT code, name, budget, status, created_at, drawn_at FROM rooms WHERE code = ?')
      .bind(code)
      .first();

    return json({ room }, 201);
  }

  // Match /api/rooms/:code/...
  const roomMatch = path.match(/^\/api\/rooms\/([A-Z0-9_-]{3,20})(?:\/(.*))?$/i);
  if (!roomMatch) {
    return errorJson('Not found', 404);
  }

  const roomCode = roomMatch[1].toUpperCase();
  const subPath = roomMatch[2] || '';

  const room = await env.DB.prepare(
    'SELECT code, name, budget, status, created_at, drawn_at FROM rooms WHERE code = ?'
  )
    .bind(roomCode)
    .first();

  if (!room) {
    return errorJson('Secret Santa room not found. Check your room code!', 404);
  }

  // GET /api/rooms/:code
  if (method === 'GET' && subPath === '') {
    const { results } = await env.DB.prepare(
      'SELECT id, name, character_id, wishlist, partner_id, solo_confirmed FROM participants WHERE room_code = ? ORDER BY id ASC'
    )
      .bind(roomCode)
      .all();

    const participants = results.map(sanitizeParticipant);
    const readiness = room.status === 'drawn' ? { ready: true, reason: null } : evaluateReadiness(participants);

    return json({
      room,
      participants,
      readiness
    });
  }

  // POST /api/rooms/:code/join
  if (method === 'POST' && subPath === 'join') {
    if (room.status !== 'open') {
      return errorJson('This Secret Santa draw has already happened! No new signups allowed.', 409);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return errorJson('Invalid JSON body.');
    }

    const name = (body?.name || '').trim();
    const pin = String(body?.pin || '').trim();
    const characterId = body?.character_id || pack.characters[0].id;
    const wishlist = String(body?.wishlist || '').trim().slice(0, 600);
    const partnerId = body?.partner_id ? Number(body.partner_id) : null;
    const soloConfirmed = Boolean(body?.solo_confirmed);

    if (!name || name.length > 40) {
      return errorJson('Name must be between 1 and 40 characters.');
    }
    if (!pin || pin.length < 2 || pin.length > 20) {
      return errorJson('Please set a secret PIN/passcode (2-20 characters) so others cannot peek at your draw.');
    }
    if (!pack.characterMap[characterId]) {
      return errorJson('Invalid character selected.');
    }

    if (partnerId !== null) {
      const partner = await env.DB.prepare(
        'SELECT id FROM participants WHERE id = ? AND room_code = ?'
      )
        .bind(partnerId, roomCode)
        .first();
      if (!partner) {
        return errorJson('Selected partner does not exist in this room.');
      }
    }

    const existing = await env.DB.prepare(
      'SELECT id FROM participants WHERE room_code = ? AND LOWER(name) = LOWER(?)'
    )
      .bind(roomCode, name)
      .first();

    if (existing) {
      return errorJson('That name is already taken in this room. Log in with your PIN instead!', 409);
    }

    const pinHash = await hashPin(roomCode, name, pin);
    const insertResult = await env.DB.prepare(
      `INSERT INTO participants (room_code, name, pin_hash, character_id, wishlist, partner_id, solo_confirmed)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(roomCode, name, pinHash, characterId, wishlist, partnerId, soloConfirmed ? 1 : 0)
      .run();

    const newId = insertResult.meta.last_row_id;
    const created = await env.DB.prepare(
      'SELECT id, name, character_id, wishlist, partner_id, solo_confirmed FROM participants WHERE id = ?'
    )
      .bind(newId)
      .first();

    const token = await signToken({ roomCode, participantId: newId }, secret);
    return json({ participant: sanitizeParticipant(created), token }, 201);
  }

  // POST /api/rooms/:code/login
  if (method === 'POST' && subPath === 'login') {
    let body;
    try {
      body = await request.json();
    } catch {
      return errorJson('Invalid JSON body.');
    }

    const name = (body?.name || '').trim();
    const pin = String(body?.pin || '').trim();
    if (!name || !pin) {
      return errorJson('Name and PIN are required.');
    }

    const participant = await env.DB.prepare(
      'SELECT * FROM participants WHERE room_code = ? AND LOWER(name) = LOWER(?)'
    )
      .bind(roomCode, name)
      .first();

    if (!participant) {
      return errorJson('Participant not found in this room.', 404);
    }

    const pinHash = await hashPin(roomCode, participant.name, pin);
    if (pinHash !== participant.pin_hash) {
      return errorJson(pack.text.wrongPin, 401);
    }

    const token = await signToken({ roomCode, participantId: participant.id }, secret);
    return json({ participant: sanitizeParticipant(participant), token });
  }

  // PATCH /api/rooms/:code/me
  if (method === 'PATCH' && subPath === 'me') {
    const me = await getAuthenticatedParticipant(request, env, roomCode);
    if (!me) {
      return errorJson('Unauthorized. Please log in with your name and PIN.', 401);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return errorJson('Invalid JSON body.');
    }

    const nextCharacterId =
      body?.character_id !== undefined ? body.character_id : me.character_id;
    if (!pack.characterMap[nextCharacterId]) {
      return errorJson('Invalid character.');
    }

    const nextWishlist =
      body?.wishlist !== undefined
        ? String(body.wishlist).trim().slice(0, 600)
        : me.wishlist;

    let nextPartnerId = me.partner_id;
    let nextSoloConfirmed = Boolean(me.solo_confirmed);

    if (body?.partner_id !== undefined || body?.solo_confirmed !== undefined) {
      if (room.status !== 'open') {
        return errorJson('Partner designations are locked because the draw has already been made.', 409);
      }

      if (body?.partner_id !== undefined) {
        nextPartnerId = body.partner_id === null || body.partner_id === '' ? null : Number(body.partner_id);
        if (nextPartnerId === me.id) {
          return errorJson('You cannot designate yourself as your own partner!');
        }
        if (nextPartnerId !== null) {
          const partner = await env.DB.prepare(
            'SELECT id FROM participants WHERE id = ? AND room_code = ?'
          )
            .bind(nextPartnerId, roomCode)
            .first();
          if (!partner) {
            return errorJson('Selected partner does not exist in this room.');
          }
          nextSoloConfirmed = false;
        }
      }

      if (body?.solo_confirmed !== undefined && nextPartnerId === null) {
        nextSoloConfirmed = Boolean(body.solo_confirmed);
      }
    }

    await env.DB.prepare(
      `UPDATE participants
       SET character_id = ?, wishlist = ?, partner_id = ?, solo_confirmed = ?
       WHERE id = ? AND room_code = ?`
    )
      .bind(
        nextCharacterId,
        nextWishlist,
        nextPartnerId,
        nextSoloConfirmed ? 1 : 0,
        me.id,
        roomCode
      )
      .run();

    const updated = await env.DB.prepare(
      'SELECT id, name, character_id, wishlist, partner_id, solo_confirmed FROM participants WHERE id = ?'
    )
      .bind(me.id)
      .first();

    return json({ participant: sanitizeParticipant(updated) });
  }

  // POST /api/rooms/:code/draw
  if (method === 'POST' && subPath === 'draw') {
    const me = await getAuthenticatedParticipant(request, env, roomCode);
    if (!me) {
      return errorJson('Unauthorized. Please log in as a participant first.', 401);
    }

    if (room.status === 'open') {
      const { results } = await env.DB.prepare(
        'SELECT id, name, character_id, wishlist, partner_id, solo_confirmed FROM participants WHERE room_code = ? ORDER BY id ASC'
      )
        .bind(roomCode)
        .all();

      const participants = results.map(sanitizeParticipant);
      const readiness = evaluateReadiness(participants);
      if (!readiness.ready) {
        return errorJson(readiness.reason, 400);
      }

      let assignment;
      try {
        assignment = solveSecretSanta(participants);
      } catch (err) {
        return errorJson(err.message, 400);
      }

      const statements = [];
      for (const [giverId, receiverId] of assignment.entries()) {
        statements.push(
          env.DB.prepare(
            'UPDATE participants SET assigned_to_id = ? WHERE id = ? AND room_code = ?'
          ).bind(receiverId, giverId, roomCode)
        );
      }
      statements.push(
        env.DB.prepare(
          "UPDATE rooms SET status = 'drawn', drawn_at = datetime('now') WHERE code = ? AND status = 'open'"
        ).bind(roomCode)
      );

      await env.DB.batch(statements);
    }

    const freshMe = await env.DB.prepare(
      'SELECT assigned_to_id FROM participants WHERE id = ? AND room_code = ?'
    )
      .bind(me.id, roomCode)
      .first();

    if (!freshMe?.assigned_to_id) {
      return errorJson('Draw failed to assign a recipient. Please try again.', 500);
    }

    const recipient = await env.DB.prepare(
      'SELECT id, name, character_id, wishlist FROM participants WHERE id = ? AND room_code = ?'
    )
      .bind(freshMe.assigned_to_id, roomCode)
      .first();

    return json({ recipient });
  }

  // GET /api/rooms/:code/my-draw
  if (method === 'GET' && subPath === 'my-draw') {
    const me = await getAuthenticatedParticipant(request, env, roomCode);
    if (!me) {
      return errorJson('Unauthorized.', 401);
    }

    if (room.status !== 'drawn' || !me.assigned_to_id) {
      return json({ recipient: null, status: room.status });
    }

    const recipient = await env.DB.prepare(
      'SELECT id, name, character_id, wishlist FROM participants WHERE id = ? AND room_code = ?'
    )
      .bind(me.assigned_to_id, roomCode)
      .first();

    return json({ recipient, status: room.status });
  }

  return errorJson('Not found', 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, env);
    }
    const ai = aiRoute(url.pathname, env);
    if (ai) return ai;
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Static assets binding not configured', { status: 500 });
  }
};
