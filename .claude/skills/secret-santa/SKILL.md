---
name: secret-santa
description: Deploy, customize and update this Secret Santa app on the user's own free Cloudflare account. Use when the user wants to deploy or host the app, put it on their own domain, change the site name or text, add or switch characters, make a character pack, or fix a failed deploy.
---

# Secret Santa: Deploy And Customize

This repo is a Cloudflare Worker: static files in `public/`, an API in `src/worker.js`, and a SQLite database in a Durable Object (`src/entry.js`). Everything runs on the user's **own** free Cloudflare account. There is no shared database or server, and nothing to create by hand: the database and the login-token secret are both set up on first use.

Work through the steps in order. Run commands yourself, and only hand a step to the user when it needs their browser or their decision.

## 1. Check The Basics

```bash
node --version   # Needs 22.5 or newer
npm install
npm test         # Checks the character packs, then runs the API tests
```

If `npm test` fails, fix that first. The character checker's messages say exactly what's wrong and where.

## 2. Ask What They Want (Only What's Missing)

Before deploying, confirm the choices that are hard to change later:

- **Site name and text.** The default is "Secret Santa". These live in `santa.config.js` under `text`, and every key is listed in `DEFAULT_TEXT` in `src/config.js`.
- **Characters.** Use `starter` (8 emoji characters, the default), `brainrot` (the example image pack), or their own pack (see section 5). **This must be settled before room links are shared,** because people's characters are saved by id.
- **Domain.** The default is a free `secret-santa.<subdomain>.workers.dev` link. A custom domain must already be on their Cloudflare account.

If they just say "deploy it", use the defaults and say so.

## 3. Log In To Cloudflare

```bash
npx wrangler whoami
```

If they're not logged in, `npx wrangler login` opens a browser, so ask the user to run it themselves by typing `! npx wrangler login`. They need a free Cloudflare account (https://dash.cloudflare.com/sign-up), and no credit card is required.

Never ask for, paste or store their Cloudflare API token or password.

If `whoami` lists **more than one account**, ask which one to use, then set `account_id = "<id>"` at the top of `wrangler.toml`. Don't commit that line if the repo is public and they'd rather keep it private.

## 4. Deploy

```bash
npm run deploy
```

Wrangler prints the live URL. Then verify it:

```bash
node scripts/smoke-test.mjs <url>          # Read-only check: site up, pack and character count
node scripts/smoke-test.mjs <url> --full   # Also runs a real room, 4 joins and a draw (leaves a harmless "Smoke Test" room)
```

Run the read-only check every time. Ask before using `--full` on a site people are already using.

### Custom Domain

Uncomment the `[[routes]]` block at the bottom of `wrangler.toml`, set `pattern` to their domain (for example `santa.example.com`), and deploy again. Cloudflare creates the DNS record and the certificate. The certificate can take a few minutes, so if the first request fails with an SSL error, wait and retry.

### Common Errors

| Error | Fix |
|---|---|
| "You need to register a workers.dev subdomain" | Brand-new accounts: let Wrangler's prompt pick one, or have the user open Workers & Pages in the Cloudflare dashboard once. Then deploy again. |
| "More than one account available" | Set `account_id` in `wrangler.toml` (see step 3). |
| A Durable Objects error mentioning the free plan or `new_classes` | The migration must stay `new_sqlite_classes = ["SantaDB"]`. The free plan only allows SQLite-backed Durable Objects. Don't change it to `new_classes`. |
| "Server is missing SESSION_SECRET" | The request didn't go through `src/entry.js`. Check that `main = "src/entry.js"` in `wrangler.toml`. |
| Custom domain "zone not found" | The domain isn't on this Cloudflare account. Add it there first, or use workers.dev. |
| Worker name already taken in their account | Change `name` in `wrangler.toml`. The URL changes to match. |

## 5. Customize Characters

The full guide is `docs/CHARACTERS.md`. In short:

- **Add a character:** add an entry to the pack's `characters/<pack>/pack.js`. It needs `id` (kebab-case and unique), `name`, `badge` (an emoji) and `accent` (a `#RRGGBB` colour). `image` is optional: a path under `/characters/<pack>/` with the file in `public/characters/<pack>/`, square and under 300 KB. Convert images with `cwebp -q 78 -resize 640 0 in.jpg -o out.webp` if it's installed.
- **New pack:** copy `characters/starter` to `characters/<name>`, edit it, register it in `characters/index.js`, and set `pack` in `santa.config.js`.
- **Without editing the config:** a `[vars]` block with `CHARACTER_PACK = "<name>"` (and optionally `SITE_NAME`) in `wrangler.toml` overrides the config at deploy time.
- Only use images the user owns or made.
- After any change, run `npm test`. Before deploying, preview with `npm run dev:local` (http://localhost:8787).

**Don't rename or remove character ids, or switch packs, on a site with existing rooms.** People's saved characters will fall back to the first one. Adding characters is always safe.

## 6. Updating Later

To ship code or character changes, pull them, run `npm test` and `npm run deploy`. The database and every room are kept across deploys, so never delete the Worker or its Durable Object to "start fresh" unless the user explicitly wants every room gone.

## 7. Report Back

Tell the user:
- the live URL
- the pack and site name in use
- the smoke-test result
- how to make their first room: open the link, then use Create a Secret Santa Group, then Copy Invite Link
