import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { handleApiRequest } from './src/worker.js';
import { aiRoute } from './src/ai-instructions.js';

const PORT = Number(process.env.PORT || 8787);
const ROOT = path.resolve('.');
const PUBLIC_DIR = path.join(ROOT, 'public');

const db = new DatabaseSync(path.join(ROOT, '.local-santa.db'));
const schema = await fs.readFile(path.join(ROOT, 'schema.sql'), 'utf8');
db.exec(schema);

/**
 * Minimal Cloudflare D1-compatible wrapper over node:sqlite
 */
function createD1Adapter(sqliteDb) {
  return {
    prepare(sql) {
      let boundParams = [];
      const stmtObj = {
        bind(...params) {
          boundParams = params;
          return stmtObj;
        },
        async first() {
          const stmt = sqliteDb.prepare(sql);
          const row = stmt.get(...boundParams);
          return row ?? null;
        },
        async all() {
          const stmt = sqliteDb.prepare(sql);
          const results = stmt.all(...boundParams);
          return { results };
        },
        async run() {
          const stmt = sqliteDb.prepare(sql);
          const info = stmt.run(...boundParams);
          return {
            meta: {
              last_row_id: Number(info.lastInsertRowid),
              changes: Number(info.changes)
            }
          };
        },
        _execRaw() {
          const stmt = sqliteDb.prepare(sql);
          return stmt.run(...boundParams);
        }
      };
      return stmtObj;
    },
    async batch(statements) {
      sqliteDb.exec('BEGIN');
      try {
        const results = [];
        for (const s of statements) {
          results.push(s._execRaw());
        }
        sqliteDb.exec('COMMIT');
        return results;
      } catch (err) {
        sqliteDb.exec('ROLLBACK');
        throw err;
      }
    }
  };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const env = {
  DB: createD1Adapter(db),
  SESSION_SECRET: 'local-dev-secret'
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (url.pathname.startsWith('/api/')) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = chunks.length > 0 ? Buffer.concat(chunks) : undefined;
      const webReq = new Request(url.toString(), {
        method: req.method,
        headers: req.headers,
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body
      });
      const webRes = await handleApiRequest(webReq, env);
      res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
      const buf = Buffer.from(await webRes.arrayBuffer());
      res.end(buf);
      return;
    }

    const ai = aiRoute(url.pathname, process.env);
    if (ai) {
      res.writeHead(ai.status, Object.fromEntries(ai.headers.entries()));
      res.end(await ai.text());
      return;
    }

    let relPath = url.pathname === '/' ? '/index.html' : url.pathname;
    const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
    let filePath = path.join(PUBLIC_DIR, safePath);

    try {
      const stat = await fs.stat(filePath);
      if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
    } catch {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const content = await fs.readFile(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  } catch (err) {
    console.error(err);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Internal server error' }));
  }
});

server.listen(PORT, () => {
  console.log(`Secret Santa running at http://localhost:${PORT}`);
});
