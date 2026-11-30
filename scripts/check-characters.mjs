// Checks Every Character Pack Before You Deploy: Run With `npm run check` (Also Part Of `npm test`).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PACKS } from '../characters/index.js';
import userConfig from '../santa.config.js';
import { DEFAULT_TEXT } from '../src/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_IMAGE_BYTES = 300 * 1024;
const IMAGE_TYPES = ['.webp', '.jpg', '.jpeg', '.png', '.gif', '.avif'];
const errors = [];
const warnings = [];

function check(packId, pack) {
  const where = `characters/${packId}/pack.js`;
  if (!pack || !Array.isArray(pack.characters)) {
    errors.push(`${where}: must export default { characters: [...] }.`);
    return;
  }
  if (pack.characters.length < 3) {
    errors.push(`${where}: needs at least 3 characters (has ${pack.characters.length}).`);
  }
  for (const key of Object.keys(pack.text || {})) {
    if (!(key in DEFAULT_TEXT)) warnings.push(`${where}: text.${key} is not a known text key, so it does nothing.`);
  }

  const seen = new Set();
  pack.characters.forEach((c, i) => {
    const label = `${where} character #${i + 1}${c?.id ? ` (${c.id})` : ''}`;
    if (!c || typeof c !== 'object') {
      errors.push(`${label}: must be an object.`);
      return;
    }
    if (!c.id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id)) {
      errors.push(`${label}: id must be lowercase words joined by dashes, like "cocoa-bear".`);
    } else if (c.id.length > 40) {
      errors.push(`${label}: id must be 40 characters or fewer.`);
    }
    if (seen.has(c.id)) errors.push(`${label}: id "${c.id}" is used twice.`);
    seen.add(c.id);

    if (!c.name || typeof c.name !== 'string') errors.push(`${label}: name is required.`);
    if (!c.badge || typeof c.badge !== 'string') errors.push(`${label}: badge (an emoji) is required.`);
    if (!/^#[0-9a-fA-F]{6}$/.test(c.accent || '')) errors.push(`${label}: accent must be a colour like "#B91C1C".`);

    if (c.image !== undefined) {
      const expectedPrefix = `/characters/${packId}/`;
      if (typeof c.image !== 'string' || !c.image.startsWith(expectedPrefix)) {
        errors.push(`${label}: image must start with "${expectedPrefix}" (the file goes in public${expectedPrefix}).`);
        return;
      }
      const file = path.join(ROOT, 'public', c.image);
      if (!IMAGE_TYPES.includes(path.extname(file).toLowerCase())) {
        errors.push(`${label}: image must be one of ${IMAGE_TYPES.join(', ')}.`);
      } else if (!fs.existsSync(file)) {
        errors.push(`${label}: image file not found at public${c.image}.`);
      } else {
        const size = fs.statSync(file).size;
        if (size > MAX_IMAGE_BYTES) {
          errors.push(`${label}: image is ${Math.round(size / 1024)} KB; keep it under 300 KB (see docs/CHARACTERS.md).`);
        }
      }
    }
  });
}

for (const [packId, pack] of Object.entries(PACKS)) check(packId, pack);

if (!PACKS[userConfig.pack]) {
  errors.push(`santa.config.js: pack "${userConfig.pack}" does not exist. Known packs: ${Object.keys(PACKS).join(', ')}.`);
}
for (const key of Object.keys(userConfig.text || {})) {
  if (!(key in DEFAULT_TEXT)) warnings.push(`santa.config.js: text.${key} is not a known text key, so it does nothing.`);
}

// A Pack Folder That Isn't Registered Is Usually A Forgotten Step
for (const dir of fs.readdirSync(path.join(ROOT, 'characters'), { withFileTypes: true })) {
  if (dir.isDirectory() && !PACKS[dir.name]) {
    warnings.push(`characters/${dir.name}/ is not listed in characters/index.js, so the app can't use it.`);
  }
}

for (const w of warnings) console.warn(`⚠️  ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`❌ ${e}`);
  console.error(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}
const total = Object.values(PACKS).reduce((n, p) => n + p.characters.length, 0);
console.log(`✅ ${Object.keys(PACKS).length} pack(s), ${total} characters, all good. Active pack: ${userConfig.pack}.`);
