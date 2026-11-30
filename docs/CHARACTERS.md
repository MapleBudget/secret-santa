# Make Your Own Characters

Each person in a room picks a character. Characters come in **packs**, and each pack is a folder in `characters/`. This guide covers adding a character, then making a whole pack.

After any change, run `npm test`. It checks your characters and tells you exactly what's wrong, if anything is.

## Add A Character To A Pack

Open the pack's file, for example `characters/starter/pack.js`, and add an entry to the `characters` list:

```js
{
  id: 'sleepy-sloth',               // Unique, lowercase, words joined by dashes
  name: 'Sleepy Sloth',             // Shown under the picture and in the reveal
  catchphrase: 'Wake me up when it is gift time.',
  badge: '🦥',                      // Shown next to the name
  accent: '#65A30D'                 // Background colour behind the emoji
},
```

That's a complete character. With no `image`, the app shows the `badge` emoji on the `accent` colour, so you don't need any pictures.

### Add A Picture (Optional)

1. Put a square image in `public/characters/<pack>/`, for example `public/characters/starter/sleepy-sloth.webp`.
2. Add `image: '/characters/starter/sleepy-sloth.webp'` to the character.

Image tips:

- **Square,** about **640 to 800 px** wide. Pictures are cropped to a square.
- **WebP** keeps files small. JPG, PNG, GIF and AVIF also work. To convert one, run `cwebp -q 78 -resize 640 0 photo.jpg -o sleepy-sloth.webp` or use [Squoosh](https://squoosh.app).
- Keep each one **under 300 KB**, because the test fails above that. Big images make the page slow on phones.
- Only use art you made, own or have permission to use. If your repo is public, so are your pictures.

## Fields

| Field | Required | What It Does |
|---|---|---|
| `id` | Yes | A unique id such as `cocoa-bear`: lowercase letters and numbers, joined by dashes, up to 40 characters. It's saved with each person, **so don't rename it after people have joined.** |
| `name` | Yes | The character's display name. |
| `badge` | Yes | An emoji (or two) shown next to the name. If there's no image, it's also the picture. |
| `accent` | Yes | A hex colour like `#B91C1C`. It's the background behind the emoji picture. |
| `image` | No | A path starting with `/characters/<pack>/`. The file goes in `public/characters/<pack>/`. |
| `emoji` | No | Use this when the picture should be a different emoji from the `badge`. |
| `catchphrase` | No | A fun line for the character. |

The **first** character in the list is the default, so it's the one picked when someone doesn't choose.

## Make A Whole Pack

1. **Copy the starter pack:**
   ```bash
   cp -r characters/starter characters/office
   ```
2. **Edit `characters/office/pack.js`.** Change `name`, the characters, and optionally:
   - `text`: wording for this pack, such as `siteName` or `revealKicker`. Any key from `DEFAULT_TEXT` in `src/config.js` works.
   - `roomCodeWords`: words used for room codes. For example `['DESK', 'COFFEE']` gives codes like `DESK42`.
   - `voiceLang`: the language used to read a character's name aloud when it's tapped in the header, for example `'en-GB'` or `'it-IT'`.
3. **Put any images** in `public/characters/office/`.
4. **Register the pack** in `characters/index.js`:
   ```js
   import office from './office/pack.js';

   export const PACKS = {
     starter,
     brainrot,
     office
   };
   ```
5. **Turn it on** in `santa.config.js` with `pack: 'office'`.
6. **Check and preview** with `npm test`, then `npm run dev:local`, then open http://localhost:8787.
7. **Deploy** with `npm run deploy`.

You can also choose the pack at deploy time without editing files, by setting a `CHARACTER_PACK` variable. Put it in `wrangler.toml`:

```toml
[vars]
CHARACTER_PACK = "office"
```

## Before You Share Your Link

Pick your pack **before** you send room links. Each person's character is saved by its `id`. If you switch packs, or rename or delete a character, after people have joined, their characters won't be found and they'll show as the pack's first character. Adding new characters is always safe.

## Share Your Pack

Made a fun pack? Send it in as a pull request (see [CONTRIBUTING.md](../CONTRIBUTING.md)) so others can use it too.
