# Runbook

For the live demo at [secretsanta.mvci.holdings](https://secretsanta.mvci.holdings): the `secret-santa` Worker on the Maple Venture Cores Inc. Cloudflare account, configured by `wrangler.mvci.toml`. If you're deploying your own copy, follow the README instead.

Cloudflare builds and deploys it from this repo (Workers Builds: root `/`, no build command, deploy command `npx wrangler deploy -c wrangler.mvci.toml`, branch `main`). The Hub triggers those builds through the Cloudflare API. GitHub Actions only runs checks (`ci.yml`) and never deploys.

Until `secret-santa` is connected to this repo in Workers Builds (Workers & Pages > secret-santa > Settings > Build), Cloudflare has nothing to build, so use the emergency path below.

## Deploy

Hub > Settings > Deploys > Deploy. It triggers Cloudflare's build of `main`. Cloudflare also builds on every push to `main`, so merging a PR ships it.

A deploy replaces code only. The database (Durable Object `SANTA_DB`) stays as it is. Durable Object migrations live in `wrangler.toml` and `wrangler.mvci.toml` and run on deploy, so add new migrations to both and never edit or remove an old tag. The custom domain `secretsanta.mvci.holdings` is in `wrangler.mvci.toml`, so deploys keep it attached.

## Roll Back

Hub > Rollback, or the Cloudflare dashboard's previous deployment (Workers & Pages > secret-santa > Deployments > the version's menu > Rollback).

A rollback can't cross a Durable Object migration. If the deploy you want to undo added one, fix forward instead.

## Emergency Path

If the Hub and Cloudflare's builds are both unavailable, deploy or roll back from a laptop with Wrangler, logged in to the Maple Venture Cores Inc. account:

```bash
npm ci && npx wrangler deploy -c wrangler.mvci.toml
npx wrangler deployments list --name secret-santa      # Find version IDs
npx wrangler rollback <version-id> --name secret-santa
```

## Logs

```bash
npx wrangler tail secret-santa
```

## Secrets

Names only. Values never go in git.

| Where | Name | Used For |
|---|---|---|
| Worker secret on `secret-santa` | `SESSION_SECRET` | Signs sign-in tokens. Deploys don't change it |

Builds use the build token Cloudflare made for the Worker, so there are no GitHub secrets for deploys.

## Who Deploys

Nelson Lee, from the Hub. Anyone who can merge to `main` also ships, because Cloudflare builds every push to `main`. Forks aren't connected, so they never deploy the demo.
