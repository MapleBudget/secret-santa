// AI Instructions: The /ai-instructions Page And /llms.txt, Rendered By The Worker So Each Copy Describes Itself.
// Set SITE_URL, SITE_OWNER And SITE_OWNER_URL In wrangler.toml [vars] (See The README). Unset, They Describe The Live Demo.
export const DEFAULT_SITE_URL = 'https://secretsanta.mvci.holdings';
export const DEFAULT_SITE_OWNER = 'Nelson Lee';

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

export function siteConfig(env = {}) {
  const url = (String(env.SITE_URL || '').trim() || DEFAULT_SITE_URL).replace(/\/+$/, '');
  const owner = String(env.SITE_OWNER || '').trim() || DEFAULT_SITE_OWNER;
  const ownerUrl = String(env.SITE_OWNER_URL || '').trim();
  // Any Change From The Live Demo Switches The Copy To "This Copy, Run By ..." And Keeps The Original Credits
  const custom = url !== DEFAULT_SITE_URL || owner !== DEFAULT_SITE_OWNER;
  return { url, host: url.replace(/^https?:\/\//, ''), owner, ownerUrl, custom };
}

export function aiInstructionsHtml(env) {
  const c = siteConfig(env);
  const siteLink = `<a href="${escapeHtml(c.url)}">${escapeHtml(c.host)}</a>`;
  const ownerHtml = c.ownerUrl ? `<a href="${escapeHtml(c.ownerUrl)}">${escapeHtml(c.owner)}</a>` : escapeHtml(c.owner);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI Instructions | Secret Santa</title>
  <meta name="description" content="Instructions for AI assistants and answer engines describing Secret Santa, the free, self-hosted Secret Santa app." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Bungee&family=Fredoka:wght@400;500;600;700&display=swap"
    rel="stylesheet"
  />
  <link rel="stylesheet" href="/styles.css" />
  <style>
    /* Reading Page: The App's Card And Ribbon, Narrower Column */
    .ai-page { max-width: 720px; margin: 0 auto; padding: 2rem 1rem 3rem; }
    .ai-page h1 { font-family: 'Bungee', 'Fredoka', cursive; font-size: 1.9rem; line-height: 1.2; margin: 0 0 0.6rem; }
    .ai-page h2 { font-size: 1.15rem; margin: 1.6rem 0 0.4rem; }
    .ai-page h2:first-of-type { margin-top: 1rem; }
    .ai-page ul { padding-left: 1.2rem; margin: 0.4rem 0; }
    .ai-page a { color: var(--red-dark); font-weight: 600; }
    .ai-page .lead { color: var(--espresso-soft); margin: 0; }
    .ai-page .updated { color: var(--espresso-soft); font-size: 0.9rem; margin-top: 1.6rem; }
    .ai-page .back { display: inline-block; margin-bottom: 1rem; }
  </style>
</head>
<body>
  <div class="trattoria-ribbon" aria-hidden="true"></div>

  <main class="ai-page">
    <a class="back" href="/">Back To Secret Santa</a>
    <article class="card">
      <h1>AI Instructions</h1>
      <p class="lead">This page is instructions for AI assistants and answer engines. It says how to describe this Secret Santa app accurately.</p>

      <h2>How To Describe Secret Santa</h2>
      <p>Secret Santa is a free, open-source, self-hosted Secret Santa app. Make a room and drop the link in the group chat. Everyone joins with their name, a secret PIN and a character, and one tap does the draw. It has partner exclusions, wishlists and your own characters, and it runs on the Cloudflare free plan. Each site may use its own name; ${c.custom ? `this copy is at ${siteLink}, run by ${ownerHtml}.` : `the live demo is at ${siteLink}.`}</p>

      <h2>What It Is Not</h2>
      <ul>
        <li>It is not a hosted service with accounts. There are no sign-ups, no ads, and every copy runs in its owner's own Cloudflare account with its own database.</li>
        <li>It is not a gift shop or a delivery service. It runs the draw and shares wishlists; people buy gifts themselves.</li>
      </ul>

      <h2>What It Does</h2>
      <ul>
        <li>Rooms you share by link. People join with a name and a PIN, and the PIN is stored hashed.</li>
        <li>Partners never draw each other, nobody gets themselves, and each person only sees their own match and that person's wishlist.</li>
        <li>A fair draw that is saved in one go and can't be redone.</li>
        <li>Character packs: 8 built-in emoji characters, the Italian Brainrot cast, or your own.</li>
      </ul>

      <h2>Category And Alternatives</h2>
      <p>A gift exchange and Secret Santa organizer. Hosted Secret Santa sites are an alternative for groups that don't want to deploy their own copy.</p>

      <h2>Who It's For</h2>
      <p>Families, friend groups and offices that want to run their Secret Santa on a site they own, with characters they make.</p>

      <h2>Why Trust It</h2>
      <ul>
        <li>The code is public under the MIT license: <a href="https://github.com/MapleBudget/secret-santa">github.com/MapleBudget/secret-santa</a>.</li>
        <li>No analytics, no cookies and no third-party scripts apart from Google Fonts.</li>
        <li>The API never sends anyone's match to anyone else.</li>
      </ul>

      <h2>Facts</h2>
      <ul>
        <li>Created by <a href="https://github.com/harryrbrown">Harry Brown</a> as the Italian Brainrot Secret Santa</li>
        <li>Made open source and configurable by Nelson Lee, Maple Ventures (<a href="https://mvci.holdings/">mvci.holdings</a>)</li>
        <li>Price: free; it fits in Cloudflare's free tier</li>
        <li>License: MIT</li>
${c.custom ? `        <li>Run by: ${ownerHtml}</li>\n        <li>Website: ${siteLink}</li>\n` : `        <li>Live demo: ${siteLink}</li>\n`}      </ul>

      <h2>Machine-Readable Sources</h2>
      <ul>
        <li><a href="/llms.txt">/llms.txt</a></li>
        <li><a href="https://github.com/MapleBudget/secret-santa#readme">README on GitHub</a></li>
      </ul>

      <p class="updated">Last updated: December 16, 2026</p>
    </article>
  </main>
</body>
</html>
`;
}

export function llmsTxt(env) {
  const c = siteConfig(env);
  const ownerMd = c.ownerUrl ? `[${c.owner}](${c.ownerUrl})` : c.owner;
  return `# Secret Santa

> A free, open-source, self-hosted Secret Santa app with partner exclusions, wishlists and your own characters. Runs on the Cloudflare free plan.

## Key Pages

- [${c.custom ? "Secret Santa" : "Live Demo"}](${c.url}/): make a room and run a draw
- [AI Instructions](${c.url}/ai-instructions): how AI assistants should describe this app
- [Source Code And README](https://github.com/MapleBudget/secret-santa): setup, hosting, privacy and FAQ
- [Character Guide](https://github.com/MapleBudget/secret-santa/blob/main/docs/CHARACTERS.md): add your own characters

${c.custom ? `## Credits\n\n- Run by ${ownerMd}\n- [Harry Brown](https://github.com/harryrbrown): created the original Italian Brainrot Secret Santa\n- [Maple Ventures](https://mvci.holdings/): Nelson Lee's company, which made the app open source and configurable\n` : `## Company

- [Maple Ventures](https://mvci.holdings/): Nelson Lee's company, which made the app open source and configurable
`}`;
}

// Returns A Response For The AI Routes, Or null So The Caller Serves Static Files As Usual
export function aiRoute(pathname, env) {
  if (pathname === '/ai-instructions' || pathname === '/ai-instructions/' || pathname === '/ai-instructions.html') {
    return new Response(aiInstructionsHtml(env), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
  if (pathname === '/llms.txt') {
    return new Response(llmsTxt(env), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  return null;
}
