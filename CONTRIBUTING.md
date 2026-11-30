# Contributing

Thanks for helping out! Bug fixes, small features and new character packs are all welcome.

## Getting Started

```bash
npm install
npm run dev:local   # http://localhost:8787
npm test            # Run before every pull request
```

There's no build step. The front end is plain HTML, CSS and JS in `public/`, and the API is `src/worker.js`.

## Sharing A Character Pack

1. Follow [docs/CHARACTERS.md](docs/CHARACTERS.md) to make your pack in `characters/<your-pack>/`, with any images in `public/characters/<your-pack>/`.
2. Register it in `characters/index.js`. **Leave `santa.config.js` on `starter`.**
3. Only include images you made yourself or are allowed to share, and keep each one under 300 KB.
4. Run `npm test`, then open a pull request with a screenshot of the character picker.

## Pull Requests

- Keep each pull request to one change.
- Add or update a test in `tests/` if you change how the API or the draw works.
- Don't add tracking, analytics or new third-party scripts.
