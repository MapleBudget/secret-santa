# Runbook

For the live demo at [secretsanta.mvci.holdings](https://secretsanta.mvci.holdings): the `secret-santa` Worker on the Maple Venture Cores Inc. Cloudflare account, configured by `wrangler.mvci.toml`. If you're deploying your own copy, follow the README instead.

Deploy mode: **gated**. The demo stores real rooms, names, PINs and wishlists in a SQLite Durable Object, so every deploy is a manual run that waits for a reviewer.

## Deploy

Actions > Deploy Demo > Run workflow with `action = deploy`. It runs the tests and bundle checks, then waits for a reviewer on the `production` environment, then runs `wrangler deploy -c wrangler.mvci.toml`.

A deploy replaces code only. The database (Durable Object `SANTA_DB`) stays as it is. Durable Object migrations live in `wrangler.toml` and `wrangler.mvci.toml` and run on deploy, so add new migrations to both and never edit or remove an old tag. The custom domain `secretsanta.mvci.holdings` is in `wrangler.mvci.toml`, so deploys keep it attached.

## Roll Back

Run the same workflow with `action = rollback`. Leave `version_id` empty to go back one version, or paste a version ID from:

```bash
npx wrangler deployments list --name secret-santa
```

A rollback can't cross a Durable Object migration. If the deploy you want to undo added one, fix forward instead.

## Logs

```bash
npx wrangler tail secret-santa
```

## Secrets

Names only. Values never go in git.

| Where | Name | Used For |
|---|---|---|
| GitHub repo secret | `CLOUDFLARE_API_TOKEN` | Deploys and rollbacks |
| GitHub repo variable | `CLOUDFLARE_ACCOUNT_ID` | Deploys and rollbacks |
| Worker secret on `secret-santa` | `SESSION_SECRET` | Signs sign-in tokens. Deploys don't change it |

## Who Approves

Nelson Lee, as the required reviewer on the `production` environment (Settings > Environments > production). Forks never run the deploy workflow.
