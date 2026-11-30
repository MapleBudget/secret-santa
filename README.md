# 🎅 Secret Santa

A free Secret Santa app that you host yourself. You make a room, share the link, and everyone signs up with a name and a secret PIN. When everyone has joined, one tap runs a fair draw. Partners never draw each other, and each person sees only their own match.

**It runs entirely on Cloudflare's free plan,** including the database, so you never pay anything or set up a server. You can also make it yours with your own characters, name and text.

**[Live demo](https://secretsanta.mvci.holdings)** (running the Italian Brainrot pack)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/MapleBudget/secret-santa)

<p>
  <img src="docs/screenshots/starter-1-landing.webp" width="200" alt="Landing page with the starter pack" />
  <img src="docs/screenshots/starter-4-signup.webp" width="200" alt="Sign up and pick a character" />
  <img src="docs/screenshots/starter-3-reveal.webp" width="200" alt="The reveal" />
  <img src="docs/screenshots/brainrot-2-room.webp" width="200" alt="A room using the Italian Brainrot pack" />
</p>

## Features

- **No accounts.** People join with a name and a PIN. Each PIN is stored hashed, and it keeps everyone else from peeking at your draw.
- **Partner exclusions.** Each person can name a partner, and partners never draw each other. Anyone without a partner ticks "Solo".
- **Wishlists.** Everyone can add or edit a wishlist, and the person who draws them sees it in the reveal.
- **A fair draw.** Nobody draws themselves, and every rule is respected. The draw is saved in a single transaction and can't be redone.
- **Your own characters.** Each person picks a character. The app ships with an emoji pack that needs no images, plus an Italian Brainrot pack as an example. You can add characters in a few minutes.
- **Free hosting.** The front end, API and database all run on Cloudflare's free plan.

## Why Cloudflare? It's Free, Backend Included

We recommend deploying on Cloudflare because its free Workers plan runs the **whole app**: the website, the API and the database. The database is a [SQLite-backed Durable Object](https://developers.cloudflare.com/durable-objects/), so there's no database service to sign up for, nothing to configure and no bill. Cloudflare creates it for you the first time you deploy.

What the free plan gives you:

| | Free Plan |
|---|---|
| Requests | 100,000 a day |
| Database storage | 5 GB per account (1 GB per Durable Object) |
| Static files (pages, images) | Free and unlimited |
| Cost | $0, no credit card needed |

A Secret Santa room takes up a few kilobytes, so a family, friend group or office will never come close to these limits. See Cloudflare's [Durable Objects limits](https://developers.cloudflare.com/durable-objects/platform/limits/) and the [free plan announcement](https://developers.cloudflare.com/changelog/2025-04-07-durable-objects-free-tier/).

All you need is a free [Cloudflare account](https://dash.cloudflare.com/sign-up).

## Deploy

### Option 1: The Button

Click **Deploy to Cloudflare** above. Cloudflare copies this repo to your GitHub account, builds the project and gives you a link like `secret-santa.<you>.workers.dev`. Each push to your copy redeploys the site.

### Option 2: The Command Line

You need [Node.js](https://nodejs.org) 22.5 or newer.

```bash
git clone https://github.com/MapleBudget/secret-santa.git
cd secret-santa
npm install
npx wrangler login     # Opens your browser once to connect your Cloudflare account
npm run deploy
```

Wrangler prints your site's link when it's done. That's it: no database to create and no secret to set.

To use your own domain, uncomment the `[[routes]]` block at the bottom of `wrangler.toml` and put in a domain that's already on your Cloudflare account.

## Run It On Your Computer

```bash
npm run dev:local      # Plain Node, no Cloudflare login needed: http://localhost:8787
npm run dev            # The real Cloudflare runtime, locally: http://localhost:8787
npm test               # Checks your characters, then runs the tests
```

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

### Characters

The characters live in **packs** in the `characters/` folder:

- **`starter`** (the default) has 8 emoji characters and needs no images.
- **`brainrot`** is the original Italian Brainrot cast, with pictures.

To switch packs, change `pack` in `santa.config.js`. To add your own characters, or a whole new pack with your family's faces or your office's in-jokes, follow the **[character guide](docs/CHARACTERS.md)**. It takes about five minutes.

> **Pick your pack before you share room links.** People's chosen characters are saved by id, so switching packs after people join resets them to the first character.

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
