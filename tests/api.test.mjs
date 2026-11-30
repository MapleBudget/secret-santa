import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { handleApiRequest } from '../src/worker.js';
import { PACKS } from '../characters/index.js';

async function createTestEnv(extra = {}) {
  const db = new DatabaseSync(':memory:');
  const schema = await fs.readFile(new URL('../schema.sql', import.meta.url), 'utf8');
  db.exec(schema);

  const D1 = {
    prepare(sql) {
      let boundParams = [];
      const stmtObj = {
        bind(...params) {
          boundParams = params;
          return stmtObj;
        },
        async first() {
          return db.prepare(sql).get(...boundParams) ?? null;
        },
        async all() {
          return { results: db.prepare(sql).all(...boundParams) };
        },
        async run() {
          const info = db.prepare(sql).run(...boundParams);
          return {
            meta: {
              last_row_id: Number(info.lastInsertRowid),
              changes: Number(info.changes)
            }
          };
        },
        _execRaw() {
          return db.prepare(sql).run(...boundParams);
        }
      };
      return stmtObj;
    },
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const res = statements.map((s) => s._execRaw());
        db.exec('COMMIT');
        return res;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    }
  };

  return { DB: D1, SESSION_SECRET: 'test-secret', ...extra };
}

async function req(env, path, method = 'GET', body = null, token = null) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const request = new Request(`http://localhost${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const response = await handleApiRequest(request, env);
  const data = await response.json();
  return { status: response.status, data };
}

for (const packId of Object.keys(PACKS)) {
test(`full Secret Santa lifecycle with partner exclusions and wishlists (${packId} pack)`, async () => {
  const env = await createTestEnv({ CHARACTER_PACK: packId });
  const ids = PACKS[packId].characters.map((c) => c.id);

  // 1. Create room
  const createRes = await req(env, '/api/rooms', 'POST', {
    name: 'Natale Brainrot Test',
    budget: '$25'
  });
  assert.equal(createRes.status, 201);
  const code = createRes.data.room.code;

  // 2. Join 4 participants
  const marco = await req(env, `/api/rooms/${code}/join`, 'POST', {
    name: 'Marco',
    pin: '1111',
    character_id: ids[0 % ids.length],
    wishlist: 'Wooden bat and espresso'
  });
  assert.equal(marco.status, 201);

  const giulia = await req(env, `/api/rooms/${code}/join`, 'POST', {
    name: 'Giulia',
    pin: '2222',
    character_id: ids[1 % ids.length],
    wishlist: 'Pointe shoes',
    partner_id: marco.data.participant.id
  });
  assert.equal(giulia.status, 201);

  // Marco updates partner to Giulia
  const marcoPatch = await req(
    env,
    `/api/rooms/${code}/me`,
    'PATCH',
    { partner_id: giulia.data.participant.id },
    marco.data.token
  );
  assert.equal(marcoPatch.status, 200);

  const luca = await req(env, `/api/rooms/${code}/join`, 'POST', {
    name: 'Luca',
    pin: '3333',
    character_id: ids[2 % ids.length],
    wishlist: 'Mini katana letter opener'
  });
  assert.equal(luca.status, 201);

  const sofia = await req(env, `/api/rooms/${code}/join`, 'POST', {
    name: 'Sofia',
    pin: '4444',
    character_id: ids[3 % ids.length],
    wishlist: 'Toy airplane',
    partner_id: luca.data.participant.id
  });
  assert.equal(sofia.status, 201);

  // Before Luca designates Sofia or Solo, room should NOT be ready
  const beforeReady = await req(env, `/api/rooms/${code}`);
  assert.equal(beforeReady.data.readiness.ready, false);

  // Luca designates Sofia
  await req(
    env,
    `/api/rooms/${code}/me`,
    'PATCH',
    { partner_id: sofia.data.participant.id },
    luca.data.token
  );

  // Check readiness and ensure no sensitive fields leak
  const roomState = await req(env, `/api/rooms/${code}`);
  assert.equal(roomState.data.readiness.ready, true);
  for (const p of roomState.data.participants) {
    assert.equal(p.pin_hash, undefined);
    assert.equal(p.assigned_to_id, undefined);
  }

  // 3. Draw!
  const drawRes = await req(env, `/api/rooms/${code}/draw`, 'POST', null, marco.data.token);
  assert.equal(drawRes.status, 200);
  assert.ok(drawRes.data.recipient);

  // 4. Verify all 4 draws satisfy partner exclusions and bijectivity
  const users = [
    { name: 'Marco', id: marco.data.participant.id, token: marco.data.token, partnerId: giulia.data.participant.id },
    { name: 'Giulia', id: giulia.data.participant.id, token: giulia.data.token, partnerId: marco.data.participant.id },
    { name: 'Luca', id: luca.data.participant.id, token: luca.data.token, partnerId: sofia.data.participant.id },
    { name: 'Sofia', id: sofia.data.participant.id, token: sofia.data.token, partnerId: luca.data.participant.id }
  ];

  const drawnIds = new Set();
  for (const u of users) {
    const myDraw = await req(env, `/api/rooms/${code}/my-draw`, 'GET', null, u.token);
    assert.equal(myDraw.status, 200);
    const rec = myDraw.data.recipient;
    assert.ok(rec, `${u.name} must have a recipient`);
    assert.notEqual(rec.id, u.id, `${u.name} cannot draw themselves`);
    assert.notEqual(rec.id, u.partnerId, `${u.name} cannot draw their partner`);
    drawnIds.add(rec.id);
  }
  assert.equal(drawnIds.size, 4, 'All 4 participants must be drawn');
});
}

test('config endpoint returns the pack text and characters', async () => {
  const env = await createTestEnv({ CHARACTER_PACK: 'brainrot', SITE_NAME: 'Test Santa' });
  const res = await req(env, '/api/config');
  assert.equal(res.status, 200);
  assert.equal(res.data.pack, 'brainrot');
  assert.equal(res.data.text.siteName, 'Test Santa');
  assert.equal(res.data.characters.length, PACKS.brainrot.characters.length);
});

test('join defaults to the first character of the pack', async () => {
  const env = await createTestEnv({ CHARACTER_PACK: 'starter' });
  const room = await req(env, '/api/rooms', 'POST', { name: 'Default Test' });
  const joined = await req(env, `/api/rooms/${room.data.room.code}/join`, 'POST', { name: 'Ana', pin: '1234' });
  assert.equal(joined.status, 201);
  assert.equal(joined.data.participant.character_id, PACKS.starter.characters[0].id);
});

test('refuses to run without a session secret', async () => {
  const env = await createTestEnv({ SESSION_SECRET: undefined });
  const res = await req(env, '/api/config');
  assert.equal(res.status, 500);
});
