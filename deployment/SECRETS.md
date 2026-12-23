# Secrets

Every environment variable for both environments lives in Bitwarden Secrets Manager. Nothing is
typed into the Vercel dashboard, the VPS or GitHub by hand any more, with the two exceptions listed
under [What stays out](#what-stays-out) and the two Tailscale variables under
[Bootstrap](#bootstrap).

## The model

Two projects, two machine accounts, one account per project, `Can read`:

| Project       | Machine account | Reads                                                         |
| ------------- | --------------- | ------------------------------------------------------------- |
| `grnyte-dev`  | `grnyte-dev`    | your laptop                                                   |
| `grnyte-prod` | `grnyte-prod`   | Vercel prod project, `powersync-prod`, the post-deploy canary |

The access token **is** the environment selector. Because a machine account can see exactly one
project, no project id, no environment name and no per-environment branch appears in
`deployment/secrets.mjs` or in the workflows: point `BWS_ACCESS_TOKEN` at prod and every command
below talks to prod.

Secret keys are the environment variable names, verbatim, so the same key exists in both
projects with different values.

Which half of a project goes where:

- `PS_*` is the PowerSync service's. It goes to the VPS and is kept off Vercel. Which ones is decided
  in one place: whatever `deploy-vps.yml`'s allowlist names, the same step writes to `.env.prod`, so
  adding a `PS_*` is one line rather than two that can disagree (the service refuses any other prefix
  in `!env`). Anything in both the vault and the compose file is a knob you cannot turn, because
  `environment:` overrides `env_file:`. The vault holds `PS_DATA_SOURCE_URI` (prod Postgres over the direct connection,
  never the pooler), `PS_JWKS_URI` (the project's `https://<ref>.supabase.co/auth/v1/.well-known/jwks.json`),
  `PS_SUPABASE_JWT_SECRET` (the legacy JWT secret, only while HS256 tokens are still accepted) and `PS_ADMIN_TOKEN` (any long
  random string; it guards the admin API, which nginx already refuses from outside). `PS_MONGO_URI`
  and `PS_DATA_SOURCE_SSLMODE` stay in `docker-compose.vps.yml`, beside the containers they describe.
  Until these are in `deploy-vps.yml`'s allowlist, `powersync-prod` exits on a missing variable.
  `sync-health-prod` reads `PS_ADMIN_TOKEN` from `.env.health`, which `deploy-vps.yml` writes beside
  `.env.prod` with that one line and nothing else; the app never holds it, and reads
  the sidecar's verdict at the public `/health/sync`. `SYNC_HEALTH_URL` is a local override only and
  belongs in no vault project.
- `VPS_SSH_KEY`, `VPS_HOST` and `VPS_USER` are the deploy's, and live in grnyte-prod. Point
  `VPS_HOST` at the box's tailnet address, not its public one. `VPS_BACKUP_DB_URL` is
  `backup-db.yml`'s: prod Postgres over the direct connection, for a role that may read every schema
  the dump lists. It is the former `ZERO_UPSTREAM_DB` entry, renamed, so it kept its uuid.
- Everything else is the app's. It goes to Vercel. `PUBLIC_POWERSYNC_URL` is the app's, not the
  server's.
- `CONDICASTER_API_KEY` lives in `grnyte-prod` only. `grnyte-dev` holds `CONDICASTER_FIXTURES=1` instead, so
  development never spends the daily allowance; that name never goes into `grnyte-prod`.
- Local development gets both halves, because it runs both. `VPS_*` is not in grnyte-dev: nothing
  local talks to the VPS.

This fits the Bitwarden **Free** plan: 2 users, 3 projects, 3 machine accounts. A fourth
environment means Teams.

## One-time setup

1. Admin Console > Billing > Subscription > check **Subscribe to Secrets Manager**.
2. Secrets Manager > **New > Project**, twice: `grnyte-dev`, `grnyte-prod`.
3. **New > Machine account**, twice, same names. In each account's **Projects** tab assign its
   one project as **Can read, write** for now; downgrade to **Can read** once the bootstrap below is
   done.
4. In each account's **Access tokens** tab, **Create access token**, expiration **Never**. The token
   is shown once and cannot be retrieved later, so put it in your Password Manager vault as you go.
5. Install the CLI: `curl https://bws.bitwarden.com/install | sh`. With sudo it lands in
   `/usr/local/bin`; if you decline the sudo prompt it falls back to `~/.local/bin`, which you then
   have to put on `PATH` yourself.

## Bootstrap

Fill each project from whatever holds the values today. `seed` creates keys that are missing and
updates the ones that already exist, so it is safe to re-run.

```bash
# dev, from the .env you already have
BWS_ACCESS_TOKEN=<dev token> node deployment/secrets.mjs seed .env

# prod, from Vercel
vercel env pull .env.tmp --environment=production --project grnyte
BWS_ACCESS_TOKEN=<prod token> node deployment/secrets.mjs seed .env.tmp
rm .env.tmp
```

Two things `vercel env pull` will not give you:

- **Sensitive** variables come back empty. Vercel cannot read those back to anyone, including you,
  so take those values from their own source (Supabase, Resend, Bunny) or from your vault.
- The `PS_*` server variables were never in Vercel. Add them with
  `bws secret create PS_DATA_SOURCE_URI '<value>' <project id>` (`bws project list` prints the id), or
  in the web vault.

Then, in GitHub:

- Environment `Production – grnyte.rocks`: add secret `BWS_ACCESS_TOKEN` (the prod token).
  The scheduled post-deploy canary reads it through an `environment:` on its job.
  An earlier version of this file asked for a repository-level `BWS_ACCESS_TOKEN_PROD` as well, so
  that a required-reviewer rule could never park a scheduled run. The trade went the other way: a
  repository secret is readable by a job on **any branch**, which is a wider standing exposure for
  production's whole secret set than a protection rule nobody has added. The risk moved rather than
  vanished, so it is written down where it bites: adding required reviewers to
  `Production – grnyte.rocks` stops the canary running at all, and a canary that does not run looks
  exactly like one that passes.
- Repository variables `TS_OAUTH_CLIENT_ID` and `TS_AUDIENCE`, from a Tailscale trust credential
  with subject `repo:robert-wettstaedt/grnyte:environment:*`, scope Auth Keys write and tag `tag:ci`.
  Every SSH job sets `environment:`, so a subject naming a branch matches none of them. Neither value
  is secret: joining also takes a token GitHub signs for that subject. They sit outside the vault
  because the join runs first, before any job holds a vault value. The tailnet policy gives `tag:ci`
  only `tcp:22` on `tag:server`, and the box carries `tag:server`.

**This is the only secret GitHub stores.** There are no repository secrets, and the only Actions
variables are the two above; every other value is read from Bitwarden at run time by
`bitwarden/sm-action`, pinned by commit in each workflow. Any other secret or variable still in the
repository's GitHub settings is left over from before the vault and read by nothing.

Finally downgrade both machine accounts to **Can read**. The workflows only read, and the
difference is not academic: the tokens live in GitHub, this repository is public, and a leaked
read-only token discloses production's secrets while a leaked writable one also lets somebody swap
`PS_JWKS_URI` for keys they control and mint JWTs the PowerSync service accepts. Disclosure versus
takeover.

Check it rather than assume it. On 2026-08-25 one account was `Can read` and the prod one was
not, which surfaced only because the same edit failed against one and succeeded against prod. All
were downgraded the same day, and that downgrade is the control here: nothing
in the workflows limits what a token could do with write access, so the grant is the only thing that
does.

The cost is that rotating a value needs the grant back temporarily: raise that account to
**Can read, write** in the web vault, run the edit, and lower it again. `bws` cannot change grants,
so this is a web vault operation. Writes are rare enough that the friction is the point.

## How a workflow reads a secret

`bitwarden/sm-action`, pinned by commit SHA, with an explicit list of `<uuid> > NAME` mappings. Two
properties earn it over the bare CLI, and both matter because this repository is public and its
Actions logs are readable by anyone:

- It registers every value it retrieves with `::add-mask::`. `bws run` injects them unmasked.
- The list is an allowlist. `bws run` hands the job everything the project holds; the canary receives
  the values its list names and nothing else. Its `SUPABASE_ACCESS_TOKEN` is a scoped token with only
  Auth Config read on the prod project, for `check:prod`'s Management API rows.

The mappings live next to the jobs rather than in a GitHub variable, because `deploy-vps` and
`post-deploy` run under the same environment and need different sets, and an allowlist nobody can
review in a diff is not one. `node deployment/secrets.mjs ids` prints them in the exact input format;
uuids are identifiers rather than credentials, so they belong in a public workflow file.

Uuids are per project. `deploy-vps.yml` keeps the mapping in its `prepare-envs` job's `SECRET_IDS`.

`node deployment/secrets.mjs verify` checks those mappings against what the project actually holds.
Run it with the prod token; every uuid in the workflows is prod's, so one reported as not in
the project is dead. Worth doing after any secret is deleted and
re-created, because that changes the uuid. The failure it exists to catch is the quiet one: a uuid
that still resolves but has been RENAMED injects the wrong value under the right name, and
`PS_ADMIN_TOKEN` carrying something else looks like an auth bug rather than a config one.

## Daily use

```bash
# Local: rewrite .env from the dev project
npm run secrets:pull

# Local, without a .env at all: real environment variables, no file, no quoting rules
bws run -- npm run dev -w @grnyte/web

# Push an environment to its Vercel project (PS_*, VPS_* and E2E_* are skipped)
BWS_ACCESS_TOKEN=<prod token> node deployment/secrets.mjs vercel grnyte

# Prod values for one branch's previews, only on purpose (a dogfood build): every push then deploys
# with them. Remove them after (`vercel env rm <KEY> preview <branch>`), and re-push a rotated secret there
BWS_ACCESS_TOKEN=<prod token> node deployment/secrets.mjs vercel grnyte preview <branch>
```

The VPS half is automatic: `deploy-vps.yml` reads its allowlist through `sm-action` on the runner,
keeps the `PS_*` values and writes them to `deployment/.env.prod` over SSH. The token never reaches
the VPS.
`post-deploy.yml` reads its nine values through `sm-action`, which writes them to `$GITHUB_ENV` for
the steps that follow. That is broader than `bws run`'s single child process, and the trade is
deliberate: the allowlist means the job never holds anything but those nine, and every one of them is
masked, which `bws run` could not offer.

**Vercel holds a copy, not a live read.** `$env/static/private` is inlined at build time, so a
changed secret needs the push above _and_ a redeploy before it takes effect.

## What stays out

`ci.yml` keeps its dummy `foobar` values and holds **no secrets at all**. It runs on every pull request
and every push to main and develop, which is the largest log surface in the repository and the
worst place to put a token that reaches a whole project.

Its only real ones were the VAPID pair, and it does not need them: `push.server.test.ts` gates on
both variables being non-empty and hands them to `web-push`, which signs against a local HTTPS server
the test stands up itself. Nothing at the other end checks the key against a subscription, so
validity is asserted and identity never is. The workflow generates a throwaway P-256 pair per run.
The deployed pair stays in the projects, where identity does matter, because rotating it invalidates
every existing push subscription.

## Rotating

A secret: change it in the web vault or with `bws secret edit <id> --value='<new>'`, then
`node deployment/secrets.mjs vercel <project>` and redeploy. For a `PS_*` value, re-run
`deploy-vps.yml` instead. Locally, `npm run secrets:pull`.

Note the `=`. `bws` parses its arguments with clap, which reads a value beginning with `-` as another
flag and fails with `unexpected argument`. Any PEM block hits this, so an SSH key cannot be passed
with the spaced form at all.

Sign in with Apple and Google: `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` (the `.p8`
contents, so pass it with `--value=`), `APPLE_SERVICES_ID`, `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are the app's and go to Vercel, read at runtime through
`$env/dynamic/private`. A provider missing any of them shows no button. The Apple client secret is
minted per request from the key, so nothing rotates on a schedule; a revoked `.p8` needs a new key
and both `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY`. The same Services ID and the Google web client ID
also go first in GoTrue's Apple and Google client ID lists on the hosted project. Rotating `SUPABASE_SECRET_KEY` also
changes the key `apple_mail_forwarding` hashes addresses with: every stored forwarding state stops
matching, and grnyte mails private Apple addresses with forwarding off again until Apple sends their
next forwarding notification.

The native app: `IOS_APP_ASSOCIATION_ENABLED` (`true` serves the Apple association file) and
`ANDROID_CERT_SHA256` (the app's signing certificate fingerprints, a comma list; set serves
`/.well-known/assetlinks.json`) stay unset in both environments until a native app ships. They go
to Vercel like the provider keys, read through `$env/dynamic/private`. The app's minimum versions
are no secret: they live in the `app_versions` row. `APP_BUNDLE_IDS` stays unset in both environments: only a
developer's stack sets it, to `rocks.grnyte,rocks.grnyte.dev`, and `npm run check:prod` fails a deployed
environment whose link files name anything but `rocks.grnyte`.

Push to the native app: `APNS_KEY_ID` and `APNS_KEY_P8` (an Apple key with the Apple Push Notifications
service enabled; the `.p8` contents with each line break written as `\n`, so pass it with `--value=`) send
to iPhones, together with the `APPLE_TEAM_ID` that Sign in with Apple already holds. `FCM_SERVICE_ACCOUNT`
(a service account's JSON key as base64 on one line) sends to Android. Create that account for this alone,
with the Firebase Cloud Messaging sending role and no other: Firebase's default admin account can read and
change the whole project. All go to Vercel in both environments and are read at runtime through
`$env/dynamic/private`. Each transport is optional by itself: while its secret is unset, the notifications
cron sends nothing through it, leaves what it owes people who are reachable only there unsent, and still
serves Web Push and the other transport. Rotating either key drops no registration, since a device's token
does not depend on it.

An access token: create the new one first, update the GitHub secret, then revoke the old one in the
machine account's **Access tokens** tab.

## Known edges

- A value containing `"`, `$` or a newline cannot be represented in a `.env` that both `dotenv`
  (drizzle) and Vite read back identically, so `pull` skips the key, names it on stderr and writes
  the rest. Change the value, or reach it with `bws secret get <id>` or `bws run --`.

  The two characters fail in Vite, silently: it runs dotenv-expand, so `pa$$w0rd` loads as `pa$` and
  `${HOME}` as your home directory, and a bare `"` closes the value early so `q"uote` loads as `q`.
  Escaping does not rescue either - `\$` fixes Vite and breaks dotenv, and neither reader turns `\"`
  back into a quote. A backslash is fine in both and is not refused. A newline is, but for the
  line-based readers downstream (docker compose's `env_file`, the grep in `deploy-vps.yml`) rather
  than for these two, which both handle it.

  `VPS_SSH_KEY` is the newline case: a PEM block is multiline, so `secrets:pull:prod` skips
  it. That is correct rather than broken - a private key has no business in
  a `.env`, and nothing local reads this one. `deploy-vps.yml` takes it from Bitwarden by uuid
  through `bitwarden/sm-action` and never sees a `.env`, so the skip costs the deploy nothing.

- `bws secret create` and `bws secret edit` take the value as a command line argument, so it is
  visible in `ps` while the command runs. Fine on your laptop, not on a shared host. `-o none` keeps
  the edited secret from being echoed back as JSON, which matters for a private key.
- **A write the machine account is not allowed answers `404 Resource not found`, not `403`.** So a
  permission problem is indistinguishable from a wrong id or a wrong token until you separate them:
  `bws project list` says which project the token reaches, and `bws secret get <id>` says whether it
  can see the secret at all. Read succeeding while edit 404s means the account is `Can read`.
