# 🎅 Secret Santa

**Run your family's or office's Secret Santa in two minutes, on a site you own, with characters you make.**

Make a room and drop the link in the group chat. Everyone joins with their name, a secret PIN and a character. When the last person is in, one tap does the draw. Couples never get each other, nobody gets themselves, and each person only ever sees their own match and that person's wishlist.

No sign-ups, no ads, no one else's servers holding your group's names.

**[Try The Live Demo →](https://secretsanta.mvci.holdings)**

![A room using the Italian Brainrot character pack](docs/screenshots/brainrot-2-room.webp)

| The reveal | Make it yours: the built-in emoji characters |
|---|---|
| ![The reveal screen](docs/screenshots/brainrot-3-reveal.webp) | ![Signing up with the starter emoji characters](docs/screenshots/starter-4-signup.webp) |

## Features

- **No accounts.** People join with a name and a PIN. The PIN is stored hashed, and it stops anyone from peeking at someone else's draw.
- **Couples are kept apart.** Each person can name a partner, and partners never draw each other. Everyone else ticks "Solo".
- **Wishlists.** Everyone can add or edit a wishlist, and their Secret Santa sees it in the reveal.
- **A fair draw.** Every rule is respected, and the draw is saved in one go. Nobody can redo it until they get the person they wanted.
- **Your own characters.** It comes with 8 emoji characters that need no images, plus the Italian Brainrot cast as an example. Swap in your family's faces or your office's in-jokes in a few minutes.
- **Costs nothing to run.** The whole app, including the database, fits in a free hosting tier (see [Hosting](#hosting)).

## Set It Up With Claude Code

This repo comes with a [Claude Code](https://claude.com/claude-code) skill, [`secret-santa`](.claude/skills/secret-santa/SKILL.md), that knows how to deploy, customize and fix this app. Open the folder in Claude Code and ask something like:

- "Deploy this to my Cloudflare account"
- "Call it The Smith Family Secret Santa and make a pack with our dogs as the characters"
- "Put it on santa.example.com"

It walks through the login, deploys, checks the live site with a smoke test, and handles the common errors for you.

## Make It Yours

### Name And Text

Open **`santa.config.js`**. It's the one file most people need to edit:

```js
export default {
  pack: 'starter',
  text: {
    siteName: 'The Smith Family Secret Santa',
    heroBadge: '🎄 Christmas 2026 🎄',
    revealKicker: '🎄 The Elves Have Spoken! 🎄',
  }
};
```

Every text key you can change, with its default, is listed in `DEFAULT_TEXT` in [`src/config.js`](src/config.js).

### AI Instructions

Every copy serves an `/ai-instructions` page and an `/llms.txt` file so AI assistants describe your site correctly. They're rendered by the Worker from [`src/ai-instructions.js`](src/ai-instructions.js), using these variables in the `[vars]` block of `wrangler.toml`:

| Variable | What it sets | Default |
|---|---|---|
| `SITE_URL` | Your site's address, used in every link | `https://secretsanta.mvci.holdings` |
| `SITE_OWNER` | Who runs this copy | `Nelson Lee` |
| `SITE_OWNER_URL` | Where the owner's name links to (optional) | None |

Leave them unset and the pages describe the live demo. Set either `SITE_URL` or `SITE_OWNER` and they describe your copy, "run by" you, while keeping the credits to Harry Brown and Nelson Lee. `npm run dev:local` reads the same names from your shell environment.

### Characters

The characters live in **packs** in the `characters/` folder:

- **`starter`** (the default) has 8 emoji characters and needs no images.
- **`brainrot`** is the original Italian Brainrot cast, with pictures.

To switch packs, change `pack` in `santa.config.js`. To add your own characters or a whole new pack, follow the **[character guide](docs/CHARACTERS.md)**. It takes about five minutes.

> **Pick your pack before you share room links.** People's chosen characters are saved by id, so switching packs after people join resets them to the first character.

## Hosting

The app is a Cloudflare Worker: plain HTML, CSS and JS for the front end, a small API, and a SQLite database in a [Durable Object](https://developers.cloudflare.com/durable-objects/). We built it this way because there's no server to manage and the whole thing fits in Cloudflare's free tier, database included. For reference, the free tier allows 100,000 requests a day and 5 GB of storage ([limits](https://developers.cloudflare.com/durable-objects/platform/limits/)), and a Secret Santa room takes up a few kilobytes.

Every copy runs in **your own** Cloudflare account, with its own database. Nothing is shared with us or with anyone else who deploys it.

### Deploy From The Command Line

You need [Node.js](https://nodejs.org) 22.5 or newer and a free Cloudflare account.

```bash
git clone https://github.com/MapleBudget/secret-santa.git
cd secret-santa
npm install
npx wrangler login     # Opens your browser once to connect your Cloudflare account
npm run deploy
```

Wrangler prints your site's link (`secret-santa.<you>.workers.dev`) when it's done. You don't need to create a database or set a secret; both are set up on the first run.

To use your own domain, uncomment the `[[routes]]` block at the bottom of `wrangler.toml`.

### Or Deploy In One Click

If you'd rather not use the command line, this copies the repo to your GitHub and deploys it to your Cloudflare account:

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/MapleBudget/secret-santa)

## Run It On Your Computer

```bash
npm run dev:local      # Plain Node, no Cloudflare login needed: http://localhost:8787
npm run dev            # The real Cloudflare runtime, locally: http://localhost:8787
npm test               # Checks your characters, then runs the tests
```

## How It Works

| Part | File |
|---|---|
| API (rooms, joining, PINs, the draw) | [`src/worker.js`](src/worker.js) |
| The draw (a constrained derangement solver) | [`src/solver.js`](src/solver.js) |
| Database (a SQLite Durable Object, made on first use) | [`src/entry.js`](src/entry.js), [`schema.sql`](schema.sql) |
| Packs and site text | [`characters/`](characters), [`santa.config.js`](santa.config.js), [`src/config.js`](src/config.js) |
| Front end (plain HTML, CSS and JS, no build step) | [`public/`](public) |

## Privacy

- PINs are stored as SHA-256 hashes, never in plain text.
- The API never sends anyone's match to anyone else, and the room page doesn't include matches.
- There are no analytics, no cookies and no third-party scripts apart from Google Fonts.
- Login tokens are signed with a random key that's generated the first time the app runs and kept in your database. If you prefer to set it yourself, run `npx wrangler secret put SESSION_SECRET`.

## FAQ

**Can someone see who they're not supposed to see?** Only if they know that person's PIN. Every match is checked against the logged-in person's token on the server.

**Someone forgot their PIN.** PINs can't be recovered, since only the hash is stored. Before the draw, they can join again under a slightly different name. There's no admin reset, which keeps the draw private, even from whoever hosts it.

**Can we redo the draw?** No. Once it's drawn it's locked, so nobody can reroll until they get the person they wanted. To start over, make a new room.

**How many people can join?** There's no hard limit. The draw needs at least 3 people, and it tells you if the partner rules make a draw impossible.

## Contributing

Bug fixes and new character packs are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

Created by [Harry Brown](https://github.com/harryrbrown) as the [Italian Brainrot Secret Santa](https://github.com/harryrbrown/italian-brainrot-secret-santa). Made open source and configurable by [Nelson Lee](https://github.com/NelsonLee-Code).

## License

[MIT](LICENSE)
