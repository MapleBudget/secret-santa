// Resolves The Active Character Pack And Site Text. Precedence (Lowest To Highest):
// DEFAULT_TEXT, Then The Pack's text, Then santa.config.js text, Then Env Vars (CHARACTER_PACK, SITE_NAME).
import userConfig from '../santa.config.js';
import { PACKS } from '../characters/index.js';

export const DEFAULT_TEXT = {
  siteName: 'Secret Santa',
  heroBadge: '🎄 HOLIDAY EDITION 🎄',
  revealKicker: '🎄 THE ELVES HAVE SPOKEN! 🎄',
  revealDone: '🤫 Got It! (Keep It Secret)',
  wrongPin: 'Wrong secret PIN! Santa is watching.',
  groupNamePlaceholder: 'e.g. Family Christmas 2026',
  budgetPlaceholder: 'e.g. $25',
  roomCodePlaceholder: 'e.g. SNOW42',
  yourNamePlaceholder: 'e.g. Alex',
  createButton: '🎄 Create Room & Get Invite Link',
  joinButton: '🎟️ Join Room',
  signupButton: '🎁 Join Secret Santa',
  loginButton: '🔑 Log In to My Profile'
};

const DEFAULT_ROOM_CODE_WORDS = ['SNOW', 'GIFT', 'ELF', 'STAR'];

const cache = new Map();

export function getPack(env = {}) {
  const key = `${env.CHARACTER_PACK || ''}|${env.SITE_NAME || ''}`;
  if (cache.has(key)) return cache.get(key);

  const packId = env.CHARACTER_PACK || userConfig.pack || 'starter';
  const pack = PACKS[packId];
  if (!pack) {
    throw new Error(`Unknown character pack "${packId}". Known packs: ${Object.keys(PACKS).join(', ')}.`);
  }

  const text = { ...DEFAULT_TEXT, ...(pack.text || {}), ...(userConfig.text || {}) };
  if (env.SITE_NAME) text.siteName = env.SITE_NAME;

  const resolved = {
    id: packId,
    characters: pack.characters,
    characterMap: Object.fromEntries(pack.characters.map((c) => [c.id, c])),
    roomCodeWords: pack.roomCodeWords?.length ? pack.roomCodeWords : DEFAULT_ROOM_CODE_WORDS,
    voiceLang: pack.voiceLang || 'en-US',
    text
  };
  cache.set(key, resolved);
  return resolved;
}
