// Cloudflare Entry Point: Runs The App (src/worker.js) With Its Database In A SQLite Durable Object, Which Is On The
// Free Plan And Needs No Setup. The Adapter Below Speaks The D1 prepare/bind/first/all/run/batch API The App Uses.
import { DurableObject } from "cloudflare:workers";
import app from "./worker.js";
import SCHEMA from "../schema.sql";

// One Durable Object Holds The Whole Database (Same Tables As schema.sql)
export class SantaDB extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      for (const stmt of splitSql(SCHEMA)) this.ctx.storage.sql.exec(stmt);
      this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
    });
  }
  // Signing Key For Login Tokens: Made Once On First Use And Kept Here, So Nobody Has To Set A Secret By Hand
  sessionSecret() {
    const row = this.ctx.storage.sql.exec("SELECT value FROM settings WHERE key = 'session_secret'").toArray()[0];
    if (row) return row.value;
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const value = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    this.ctx.storage.sql.exec("INSERT INTO settings (key, value) VALUES ('session_secret', ?)", value);
    return value;
  }
  _exec(sql, params) { return this.ctx.storage.sql.exec(sql, ...params.map(fix)); }
  query(sql, params, mode) {
    const cur = this._exec(sql, params);
    if (mode === "first") { const rows = cur.toArray(); return rows[0] ?? null; }
    if (mode === "all") return { results: cur.toArray() };
    cur.toArray();
    const meta = this.ctx.storage.sql.exec("SELECT last_insert_rowid() AS id, changes() AS n").one();
    return { meta: { last_row_id: Number(meta.id), changes: Number(meta.n) } };
  }
  // All Statements Commit Together Or Not At All, Like D1's batch()
  batch(stmts) { return this.ctx.storage.transactionSync(() => stmts.map(([sql, params]) => { this._exec(sql, params).toArray(); return { success: true }; })); }
}
const fix = (v) => (v === undefined ? null : typeof v === "boolean" ? (v ? 1 : 0) : v);
function splitSql(s) { return s.replace(/--.*$/gm, "").split(";").map((x) => x.trim()).filter(Boolean); }

function d1(stub) {
  return {
    prepare(sql) {
      let params = [];
      const st = { sql, get params() { return params; },
        bind(...p) { params = p; return st; },
        first() { return stub.query(sql, params, "first"); },
        all() { return stub.query(sql, params, "all"); },
        run() { return stub.query(sql, params, "run"); } };
      return st;
    },
    batch(stmts) { return stub.batch(stmts.map((s) => [s.sql, s.params])); },
  };
}

let cachedSecret = null;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return app.fetch(request, env, ctx);
    const stub = env.SANTA_DB.get(env.SANTA_DB.idFromName("main"));
    // A SESSION_SECRET Set With `wrangler secret put` Wins; Otherwise Use The One Stored In The Database
    const secret = env.SESSION_SECRET || cachedSecret || (cachedSecret = await stub.sessionSecret());
    return app.fetch(request, { ...env, DB: d1(stub), SESSION_SECRET: secret }, ctx);
  },
};
