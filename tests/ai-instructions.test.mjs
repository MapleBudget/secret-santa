import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { aiInstructionsHtml, llmsTxt } from '../src/ai-instructions.js';

test('defaults describe the live demo', () => {
  const html = aiInstructionsHtml({});
  assert.match(html, /the live demo is at <a href="https:\/\/secretsanta\.mvci\.holdings">secretsanta\.mvci\.holdings<\/a>\./);
  assert.match(html, /Made open source and configurable by Nelson Lee/);
  assert.match(html, /Created by <a href="https:\/\/github\.com\/harryrbrown">Harry Brown<\/a>/);
  assert.match(llmsTxt({}), /- \[Live Demo\]\(https:\/\/secretsanta\.mvci\.holdings\/\)/);
});

test('a fork describes itself and keeps the credits', () => {
  const env = { SITE_URL: 'https://santa.example.com/', SITE_OWNER: 'The <Smith> Family', SITE_OWNER_URL: 'https://example.com' };
  const html = aiInstructionsHtml(env);
  assert.doesNotMatch(html, /secretsanta\.mvci\.holdings/);
  assert.match(html, /this copy is at <a href="https:\/\/santa\.example\.com">santa\.example\.com<\/a>, run by <a href="https:\/\/example\.com">The &lt;Smith&gt; Family<\/a>\./);
  assert.match(html, /<li>Website: <a href="https:\/\/santa\.example\.com">/);
  assert.match(html, /Harry Brown/);
  assert.match(html, /Nelson Lee/);
  const txt = llmsTxt(env);
  assert.doesNotMatch(txt, /secretsanta\.mvci\.holdings/);
  assert.match(txt, /- \[AI Instructions\]\(https:\/\/santa\.example\.com\/ai-instructions\)/);
  assert.match(txt, /- Run by \[The <Smith> Family\]\(https:\/\/example\.com\)/);
});

test('the worker serves the AI routes before static assets', async () => {
  const env = { SITE_URL: 'https://santa.example.com', ASSETS: { fetch: () => new Response('asset') } };
  for (const path of ['/ai-instructions', '/ai-instructions.html']) {
    const res = await worker.fetch(new Request(`https://santa.example.com${path}`), env);
    assert.equal(res.headers.get('Content-Type'), 'text/html; charset=utf-8');
    assert.match(await res.text(), /santa\.example\.com/);
  }
  const txt = await worker.fetch(new Request('https://santa.example.com/llms.txt'), env);
  assert.match(await txt.text(), /^# Secret Santa/);
  const other = await worker.fetch(new Request('https://santa.example.com/styles.css'), env);
  assert.equal(await other.text(), 'asset');
});
