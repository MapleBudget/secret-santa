const state = {
  characters: [],
  characterMap: {},
  room: null,
  participants: [],
  readiness: { ready: false, reason: '' },
  me: null,
  token: null,
  selectedSignupChar: null,
  selectedMeChar: null,
  voiceLang: 'en-US'
};

// Renders A Character's Picture: Its Image If It Has One, Otherwise Its Emoji On Its Accent Colour
function avatarHtml(char) {
  const style = `--accent: ${escapeHtml(char.accent || '#b91c1c')}`;
  if (char.image) {
    return `<span class="avatar" style="${style}"><img src="${escapeHtml(char.image)}" alt="${escapeHtml(char.name)}" /></span>`;
  }
  return `<span class="avatar avatar-emoji" style="${style}" role="img" aria-label="${escapeHtml(char.name)}">${escapeHtml(char.emoji || char.badge || '🎁')}</span>`;
}

// Fills Every [data-text] And [data-placeholder] Element From The Site Text In santa.config.js And The Pack
function applySiteText(text) {
  for (const el of document.querySelectorAll('[data-text]')) {
    const value = text[el.dataset.text];
    if (value) el.textContent = value;
  }
  for (const el of document.querySelectorAll('[data-placeholder]')) {
    const value = text[el.dataset.placeholder];
    if (value) el.placeholder = value;
  }
  if (text.siteName) document.title = text.siteName;
}

const els = {
  toast: document.getElementById('toast'),
  jingleToggleBtn: document.getElementById('jingle-toggle-btn'),
  floatStage: document.getElementById('float-stage'),
  castStrip: document.getElementById('cast-strip'),
  landingView: document.getElementById('landing-view'),
  roomView: document.getElementById('room-view'),
  createRoomForm: document.getElementById('create-room-form'),
  createRoomName: document.getElementById('create-room-name'),
  createRoomBudget: document.getElementById('create-room-budget'),
  joinRoomForm: document.getElementById('join-room-form'),
  joinRoomCode: document.getElementById('join-room-code'),

  roomCodePill: document.getElementById('room-code-pill'),
  roomStatusPill: document.getElementById('room-status-pill'),
  roomBudgetPill: document.getElementById('room-budget-pill'),
  roomTitle: document.getElementById('room-title'),
  copyInviteBtn: document.getElementById('copy-invite-btn'),
  refreshRoomBtn: document.getElementById('refresh-room-btn'),
  leaveRoomBtn: document.getElementById('leave-room-btn'),

  authCard: document.getElementById('auth-card'),
  tabSignup: document.getElementById('tab-signup'),
  tabLogin: document.getElementById('tab-login'),
  signupForm: document.getElementById('signup-form'),
  signupName: document.getElementById('signup-name'),
  signupPin: document.getElementById('signup-pin'),
  signupCharGrid: document.getElementById('signup-character-grid'),
  signupWishlist: document.getElementById('signup-wishlist'),
  signupPartner: document.getElementById('signup-partner'),
  signupSolo: document.getElementById('signup-solo'),

  loginForm: document.getElementById('login-form'),
  loginName: document.getElementById('login-name'),
  loginPin: document.getElementById('login-pin'),

  profileCard: document.getElementById('profile-card'),
  meAvatar: document.getElementById('me-avatar'),
  meName: document.getElementById('me-name'),
  meCharLabel: document.getElementById('me-character-label'),
  logoutBtn: document.getElementById('logout-btn'),
  updateProfileForm: document.getElementById('update-profile-form'),
  mePartnerSection: document.getElementById('me-partner-section'),
  mePartnerStatus: document.getElementById('me-partner-status'),
  mePartnerSelect: document.getElementById('me-partner-select'),
  meSoloCheckbox: document.getElementById('me-solo-checkbox'),
  meWishlist: document.getElementById('me-wishlist'),
  meCharGrid: document.getElementById('me-character-grid'),

  readinessMessage: document.getElementById('readiness-message'),
  readinessCounter: document.getElementById('readiness-counter'),
  drawBtn: document.getElementById('draw-btn'),
  drawHint: document.getElementById('draw-hint'),
  participantCount: document.getElementById('participant-count'),
  participantsList: document.getElementById('participants-list'),

  revealDialog: document.getElementById('reveal-dialog'),
  closeRevealBtn: document.getElementById('close-reveal-btn'),
  doneRevealBtn: document.getElementById('done-reveal-btn'),
  revealAvatar: document.getElementById('reveal-avatar'),
  revealName: document.getElementById('reveal-name'),
  revealCharacter: document.getElementById('reveal-character'),
  revealWishlist: document.getElementById('reveal-wishlist')
};

let toastTimer = null;
function showToast(message, type = 'info') {
  els.toast.textContent = message;
  els.toast.className = `toast ${type}`;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 5000);
}

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (state.token) {
    headers['Authorization'] = `Bearer ${state.token}`;
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function getSavedSession(roomCode) {
  try {
    const raw =
      localStorage.getItem(`santa_${roomCode}`) ||
      localStorage.getItem(`brainrot_santa_${roomCode}`); // Sessions Saved Before The Rename
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(roomCode, participantId, token) {
  try {
    localStorage.setItem(
      `santa_${roomCode}`,
      JSON.stringify({ participantId, token })
    );
  } catch {
    // ignore storage quota errors
  }
}

function clearSession(roomCode) {
  try {
    localStorage.removeItem(`santa_${roomCode}`);
    localStorage.removeItem(`brainrot_santa_${roomCode}`);
  } catch {
    // ignore
  }
}

const JINGLE_PREF_KEY = 'gossip_santa_jingle';

const jinglePlayer = {
  ctx: null,
  timer: null,
  playing: false,
  step: 0,
  // Light music-box "Jingle Bells" melody: [freqHz, durationBeats]
  melody: [
    [659.25, 1], [659.25, 1], [659.25, 2],
    [659.25, 1], [659.25, 1], [659.25, 2],
    [659.25, 1], [783.99, 1], [523.25, 1.5], [587.33, 0.5], [659.25, 4],
    [698.46, 1], [698.46, 1], [698.46, 1.5], [698.46, 0.5],
    [698.46, 1], [659.25, 1], [659.25, 1], [659.25, 0.5], [659.25, 0.5],
    [659.25, 1], [587.33, 1], [587.33, 1], [659.25, 1], [587.33, 2], [783.99, 2],
    [0, 1]
  ],
  playNote(freq, durationSec) {
    if (!this.ctx || freq <= 0) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const shimmer = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.18, durationSec * 0.95));

    const shimmerGain = this.ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.15, now);

    osc.connect(gain);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    shimmer.start(now);
    osc.stop(now + durationSec);
    shimmer.stop(now + durationSec);
  },
  scheduleNext() {
    if (!this.playing) return;
    const [freq, beats] = this.melody[this.step % this.melody.length];
    this.step++;
    const beatMs = 290;
    const durationMs = beats * beatMs;
    this.playNote(freq, durationMs / 1000);
    this.timer = setTimeout(() => this.scheduleNext(), durationMs);
  },
  start() {
    if (this.playing) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.playing = true;
    this.updateButton();
    this.scheduleNext();
  },
  stop() {
    this.playing = false;
    clearTimeout(this.timer);
    this.timer = null;
    this.updateButton();
  },
  toggle() {
    if (this.playing) {
      this.stop();
      localStorage.setItem(JINGLE_PREF_KEY, 'off');
    } else {
      localStorage.setItem(JINGLE_PREF_KEY, 'on');
      this.start();
    }
  },
  updateButton() {
    if (!els.jingleToggleBtn) return;
    els.jingleToggleBtn.textContent = this.playing ? '🔊 Jingle: ON' : '🔔 Jingle: OFF';
    els.jingleToggleBtn.setAttribute('aria-pressed', String(this.playing));
    els.jingleToggleBtn.classList.toggle('is-playing', this.playing);
  }
};

function spawnFestiveFloaters(char) {
  if (!els.floatStage) return;
  const ornaments = ['❄️', '🎄', '✨', '🎁', '🔔'];
  const count = 7;

  for (let i = 0; i < count; i++) {
    const floater = document.createElement('div');
    floater.className = 'floater';

    const startX = 8 + Math.random() * 84;
    const sway = (Math.random() > 0.5 ? 1 : -1) * (24 + Math.random() * 44);
    const duration = 2.8 + Math.random() * 1.4;
    const size = 56 + Math.round(Math.random() * 34);
    const delay = i * 95;
    const ornament = ornaments[i % ornaments.length];

    floater.style.setProperty('--start-x', `${startX}%`);
    floater.style.setProperty('--sway', `${sway}px`);
    floater.style.setProperty('--duration', `${duration}s`);
    floater.style.setProperty('--size', `${size}px`);
    floater.style.animationDelay = `${delay}ms`;

    floater.innerHTML = `
      <span class="floater-sparkle">${ornament}</span>
      ${avatarHtml(char)}
    `;

    els.floatStage.appendChild(floater);
    setTimeout(() => floater.remove(), duration * 1000 + delay + 150);
  }
}

function speakCharacterName(char) {
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(char.name);
    const voices = window.speechSynthesis.getVoices();
    // Read The Name In The Pack's Language (For Example it-IT For The Italian Brainrot Pack)
    const lang = state.voiceLang.toLowerCase();
    const voice =
      voices.find((v) => v.lang.toLowerCase() === lang) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = state.voiceLang;
    }
    utter.rate = 0.95;
    utter.pitch = 0.85;
    utter.volume = 0.9;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on unsupported browsers
  }
}

function renderCastMarquee() {
  els.castStrip.innerHTML = '';
  for (const char of state.characters) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cast-chip';
    btn.setAttribute('aria-label', char.name);
    btn.innerHTML = avatarHtml(char);
    btn.addEventListener('click', () => {
      spawnFestiveFloaters(char);
      speakCharacterName(char);
    });
    els.castStrip.appendChild(btn);
  }
}

function renderCharacterPicker(container, selectedId, onSelect) {
  container.innerHTML = '';
  for (const char of state.characters) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `char-option ${char.id === selectedId ? 'selected' : ''}`;
    btn.innerHTML = `
      ${avatarHtml(char)}
      <span>${escapeHtml(char.name)}</span>
    `;
    btn.addEventListener('click', () => {
      onSelect(char.id);
      renderCharacterPicker(container, char.id, onSelect);
    });
    container.appendChild(btn);
  }
}

function populatePartnerSelect(selectEl, excludeId = null, currentPartnerId = null) {
  selectEl.innerHTML = '';
  const defaultOpt = document.createElement('option');
  defaultOpt.value = '';
  defaultOpt.textContent = excludeId
    ? '-- No partner selected --'
    : '-- Decide later (once partner signs up) --';
  selectEl.appendChild(defaultOpt);

  for (const p of state.participants) {
    if (p.id === excludeId) continue;
    const opt = document.createElement('option');
    opt.value = String(p.id);
    opt.textContent = `${p.name} (${state.characterMap[p.character_id]?.name || p.character_id})`;
    if (currentPartnerId === p.id) {
      opt.selected = true;
    }
    selectEl.appendChild(opt);
  }
}

function getParticipantName(id) {
  return state.participants.find((p) => p.id === id)?.name || 'Unknown';
}

function renderRoom() {
  const { room, participants, readiness, me } = state;
  if (!room) return;

  els.landingView.hidden = true;
  els.roomView.hidden = false;

  els.roomCodePill.textContent = `CODE: ${room.code}`;
  els.roomTitle.textContent = room.name;

  els.roomStatusPill.textContent = room.status === 'drawn' ? '🎄 DRAW COMPLETE' : '🟢 OPEN FOR SIGNUPS';
  els.roomStatusPill.className = `pill ${room.status === 'drawn' ? 'pill-drawn' : 'pill-open'}`;

  if (room.budget) {
    els.roomBudgetPill.textContent = `💰 Budget: ${room.budget}`;
    els.roomBudgetPill.hidden = false;
  } else {
    els.roomBudgetPill.hidden = true;
  }

  // Auth vs Profile
  if (me) {
    els.authCard.hidden = true;
    els.profileCard.hidden = false;
    const char = state.characterMap[me.character_id] || state.characters[0];
    els.meAvatar.innerHTML = avatarHtml(char);
    els.meName.textContent = me.name;
    els.meCharLabel.textContent = `${char.badge} ${char.name}`;
    els.meWishlist.value = me.wishlist || '';
    state.selectedMeChar = me.character_id;

    renderCharacterPicker(els.meCharGrid, state.selectedMeChar, (id) => {
      state.selectedMeChar = id;
    });

    const locked = room.status === 'drawn';
    els.mePartnerSelect.disabled = locked;
    els.meSoloCheckbox.disabled = locked;

    populatePartnerSelect(els.mePartnerSelect, me.id, me.partner_id);
    els.meSoloCheckbox.checked = Boolean(me.solo_confirmed);

    const incomingPartner = participants.find((p) => p.partner_id === me.id);
    if (me.partner_id) {
      els.mePartnerStatus.textContent = `Excluded: ${getParticipantName(me.partner_id)}`;
    } else if (incomingPartner) {
      els.mePartnerStatus.textContent = `Linked by ${incomingPartner.name}`;
    } else if (me.solo_confirmed) {
      els.mePartnerStatus.textContent = 'Solo Confirmed';
    } else {
      els.mePartnerStatus.textContent = 'Needs Selection';
    }
  } else {
    els.authCard.hidden = false;
    els.profileCard.hidden = true;
    populatePartnerSelect(els.signupPartner, null, null);
    renderCharacterPicker(els.signupCharGrid, state.selectedSignupChar, (id) => {
      state.selectedSignupChar = id;
    });

    if (room.status === 'drawn') {
      els.tabSignup.disabled = true;
      switchAuthTab('login');
    } else {
      els.tabSignup.disabled = false;
    }
  }

  // Readiness & Draw button
  const readyCount = participants.filter(
    (p) => p.partner_id != null || p.solo_confirmed
  ).length;
  els.readinessCounter.textContent = `${readyCount} / ${participants.length} Ready`;

  if (room.status === 'drawn') {
    els.readinessMessage.textContent =
      'The Secret Santa draw is complete! Log in as yourself and click below to reveal your match.';
    els.drawBtn.textContent = '🎁 REVEAL MY SECRET SANTA!';
    els.drawBtn.disabled = !me;
    els.drawHint.textContent = me
      ? 'Click to see who you are buying a gift for (only visible to you).'
      : 'Log in with your Name & PIN on the left to reveal your Secret Santa match.';
  } else if (readiness.ready) {
    els.readinessMessage.textContent =
      'All participants are registered and partner exclusions are set! Ready to draw!';
    els.drawBtn.textContent = '🎁 DRAW MY SECRET SANTA!';
    els.drawBtn.disabled = !me;
    els.drawHint.textContent = me
      ? 'Clicking this locks the group, runs the exclusion-safe draw, and reveals your match!'
      : 'Sign up or log in on the left to trigger the draw.';
  } else {
    els.readinessMessage.textContent = readiness.reason || 'Waiting for participants...';
    els.drawBtn.textContent = '🎁 DRAW MY SECRET SANTA!';
    els.drawBtn.disabled = true;
    els.drawHint.textContent =
      'Every participant must either designate a partner or confirm Solo before the draw.';
  }

  // Participants Roster
  els.participantCount.textContent = String(participants.length);
  els.participantsList.innerHTML = '';

  for (const p of participants) {
    const char = state.characterMap[p.character_id] || state.characters[0];
    const li = document.createElement('li');
    li.className = `participant-item ${me && me.id === p.id ? 'is-me' : ''}`;

    let partnerBadge = '<span class="pill pill-sm">⏳ Needs Partner/Solo</span>';
    if (p.partner_id) {
      partnerBadge = `<span class="pill pill-sm">💑 Partner: ${escapeHtml(
        getParticipantName(p.partner_id)
      )}</span>`;
    } else if (p.solo_confirmed) {
      partnerBadge = '<span class="pill pill-sm">🧍 Solo</span>';
    }

    const wishlistHtml = p.wishlist
      ? `<p class="wishlist-preview">🎁 <strong>Wishlist:</strong> ${escapeHtml(p.wishlist)}</p>`
      : `<p class="wishlist-preview muted"><em>No wishlist entered yet.</em></p>`;

    li.innerHTML = `
      ${avatarHtml(char)}
      <div class="participant-meta">
        <div class="participant-name-row">
          <strong>${escapeHtml(p.name)}</strong>
          ${me && me.id === p.id ? '<span class="pill pill-sm pill-open">YOU</span>' : ''}
          ${partnerBadge}
        </div>
        <div class="small muted">${char.badge} ${escapeHtml(char.name)}</div>
        ${wishlistHtml}
      </div>
    `;
    els.participantsList.appendChild(li);
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function switchAuthTab(tab) {
  const isSignup = tab === 'signup';
  els.tabSignup.classList.toggle('active', isSignup);
  els.tabLogin.classList.toggle('active', !isSignup);
  els.tabSignup.setAttribute('aria-selected', String(isSignup));
  els.tabLogin.setAttribute('aria-selected', String(!isSignup));
  els.signupForm.hidden = !isSignup;
  els.loginForm.hidden = isSignup;
}

async function loadRoom(code) {
  const cleanCode = code.trim().toUpperCase();
  const data = await api(`/api/rooms/${encodeURIComponent(cleanCode)}`);
  state.room = data.room;
  state.participants = data.participants;
  state.readiness = data.readiness;

  const saved = getSavedSession(cleanCode);
  if (saved?.token) {
    state.token = saved.token;
    state.me = state.participants.find((p) => p.id === saved.participantId) || null;
    if (!state.me) {
      state.token = null;
      clearSession(cleanCode);
    }
  } else {
    state.token = null;
    state.me = null;
  }

  const url = new URL(window.location.href);
  url.searchParams.set('room', cleanCode);
  window.history.replaceState({}, '', url.toString());

  renderRoom();
}

function showRevealModal(recipient) {
  const char = state.characterMap[recipient.character_id] || state.characters[0];
  els.revealAvatar.innerHTML = avatarHtml(char);
  els.revealName.textContent = recipient.name;
  els.revealCharacter.textContent = `${char.badge} ${char.name}`;
  els.revealWishlist.textContent = recipient.wishlist
    ? recipient.wishlist
    : 'No wishlist provided — surprise them with something unforgettable!';

  els.revealDialog.showModal();
}

// Event listeners
els.tabSignup.addEventListener('click', () => switchAuthTab('signup'));
els.tabLogin.addEventListener('click', () => switchAuthTab('login'));

els.createRoomForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const { room } = await api('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({
        name: els.createRoomName.value,
        budget: els.createRoomBudget.value
      })
    });
    await loadRoom(room.code);
    showToast(`Room ${room.code} created! Share the invite link with your group.`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
});

els.joinRoomForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await loadRoom(els.joinRoomCode.value);
  } catch (err) {
    showToast(err.message, 'error');
  }
});

els.copyInviteBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    showToast('Invite link copied to clipboard! Send it to the group chat.', 'success');
  } catch {
    showToast(`Share this room code: ${state.room?.code}`, 'info');
  }
});

els.refreshRoomBtn.addEventListener('click', async () => {
  if (!state.room) return;
  try {
    await loadRoom(state.room.code);
    showToast('Room refreshed!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
});

els.leaveRoomBtn.addEventListener('click', () => {
  state.room = null;
  state.participants = [];
  state.me = null;
  state.token = null;
  const url = new URL(window.location.href);
  url.searchParams.delete('room');
  window.history.replaceState({}, '', url.toString());
  els.roomView.hidden = true;
  els.landingView.hidden = false;
});

els.signupPartner.addEventListener('change', () => {
  if (els.signupPartner.value) {
    els.signupSolo.checked = false;
  }
});

els.signupSolo.addEventListener('change', () => {
  if (els.signupSolo.checked) {
    els.signupPartner.value = '';
  }
});

els.mePartnerSelect.addEventListener('change', () => {
  if (els.mePartnerSelect.value) {
    els.meSoloCheckbox.checked = false;
  }
});

els.meSoloCheckbox.addEventListener('change', () => {
  if (els.meSoloCheckbox.checked) {
    els.mePartnerSelect.value = '';
  }
});

els.signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const partnerVal = els.signupPartner.value;
    const data = await api(`/api/rooms/${state.room.code}/join`, {
      method: 'POST',
      body: JSON.stringify({
        name: els.signupName.value,
        pin: els.signupPin.value,
        character_id: state.selectedSignupChar,
        wishlist: els.signupWishlist.value,
        partner_id: partnerVal ? Number(partnerVal) : null,
        solo_confirmed: els.signupSolo.checked
      })
    });
    saveSession(state.room.code, data.participant.id, data.token);
    els.signupForm.reset();
    await loadRoom(state.room.code);
    showToast(`Welcome, ${data.participant.name}!`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
});

els.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await api(`/api/rooms/${state.room.code}/login`, {
      method: 'POST',
      body: JSON.stringify({
        name: els.loginName.value,
        pin: els.loginPin.value
      })
    });
    saveSession(state.room.code, data.participant.id, data.token);
    els.loginForm.reset();
    await loadRoom(state.room.code);
    showToast(`Logged in as ${data.participant.name}!`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
});

els.logoutBtn.addEventListener('click', () => {
  if (state.room) {
    clearSession(state.room.code);
  }
  state.me = null;
  state.token = null;
  renderRoom();
});

els.updateProfileForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const payload = {
      character_id: state.selectedMeChar,
      wishlist: els.meWishlist.value
    };
    if (state.room.status === 'open') {
      payload.partner_id = els.mePartnerSelect.value ? Number(els.mePartnerSelect.value) : null;
      payload.solo_confirmed = els.meSoloCheckbox.checked;
    }
    await api(`/api/rooms/${state.room.code}/me`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
    await loadRoom(state.room.code);
    showToast('Profile & partner settings saved!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
});

els.drawBtn.addEventListener('click', async () => {
  try {
    const data = await api(`/api/rooms/${state.room.code}/draw`, {
      method: 'POST'
    });
    await loadRoom(state.room.code);
    showRevealModal(data.recipient);
  } catch (err) {
    showToast(err.message, 'error');
  }
});

els.closeRevealBtn.addEventListener('click', () => els.revealDialog.close());
els.doneRevealBtn.addEventListener('click', () => els.revealDialog.close());
els.revealDialog.addEventListener('click', (e) => {
  if (e.target === els.revealDialog) {
    els.revealDialog.close();
  }
});

async function init() {
  els.jingleToggleBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    jinglePlayer.toggle();
  });

  // Start light jingle on first user interaction unless explicitly turned off
  const autoStartOnFirstGesture = () => {
    if (localStorage.getItem(JINGLE_PREF_KEY) !== 'off' && !jinglePlayer.playing) {
      jinglePlayer.start();
    }
    window.removeEventListener('pointerdown', autoStartOnFirstGesture);
  };
  window.addEventListener('pointerdown', autoStartOnFirstGesture, { once: true });

  try {
    const { characters, text, voiceLang } = await api('/api/config');
    applySiteText(text);
    state.voiceLang = voiceLang || 'en-US';
    state.characters = characters;
    state.selectedSignupChar = characters[0]?.id ?? null;
    state.selectedMeChar = characters[0]?.id ?? null;
    state.characterMap = Object.fromEntries(characters.map((c) => [c.id, c]));
    renderCastMarquee();

    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      await loadRoom(roomParam);
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

init();
