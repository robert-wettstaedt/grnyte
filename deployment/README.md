# VPS Deployment

## Architecture

- **Single VPS deployment** with nginx in front of the PowerSync service
- **Production instance**: `sync.grnyte.rocks`
- **SSL/TLS**: Automatic SSL certificates via Let's Encrypt
- **Migration-friendly**: Can easily be split to separate servers in the future

## Files

- `docker-compose.vps.yml` - Docker Compose configuration for PowerSync, its MongoDB storage, the
  compactor, the sync health sidecar and nginx
- `nginx.vps.conf` - Domain-based nginx configuration with SSL support
- `.env.prod` - Instance environment variables (written during deployment)
- `.env.health` - `PS_ADMIN_TOKEN` alone, for `sync-health-prod` (written during deployment)
- `powersync/service.yaml` - PowerSync config for the VPS; `powersync/service.local.yaml` is the same
  without `jwks_uri`, for the shared local stack, which has no JWKS

## Deployment

### Automatic (GitHub Actions)

The deployment is handled automatically by the `deploy-vps.yml` GitHub Actions workflow when changes
under `deployment/` are pushed to the main branch. The workflow:

1. Writes `.env.prod` and `.env.health` from the Bitwarden project
2. Deploys the stack using `docker-compose.vps.yml`
3. Waits for PowerSync to report healthy, then checks `sync.grnyte.rocks` through nginx

### Manual Deployment

If you need to deploy manually:

```bash
# SSH into your VPS
ssh user@your-vps

# Navigate to deployment directory
cd ~/vps-deployment/deployment

# Write the environment files from Bitwarden. Run this from a checkout on
# your machine, not on the VPS: no access token belongs on that box.
BWS_ACCESS_TOKEN=<prod token> node deployment/secrets.mjs pull env.all
grep '^PS_' env.all | ssh user@your-vps 'cat > ~/vps-deployment/deployment/.env.prod'
grep '^PS_ADMIN_TOKEN=' env.all | ssh user@your-vps 'cat > ~/vps-deployment/deployment/.env.health'
rm env.all

# Clean up any existing deployment (MongoDB is derived state: PowerSync rebuilds it)
docker compose -f docker-compose.vps.yml down --remove-orphans
docker network prune -f

# Deploy
docker compose -f docker-compose.vps.yml up -d

# Check status
docker compose -f docker-compose.vps.yml ps
docker compose -f docker-compose.vps.yml logs
```

## Environment Variables

`.env.prod` holds the `PS_*` half of the environment's Bitwarden project and nothing else. The app's
own secrets stay off this box. `PS_DATA_SOURCE_URI` is the database PowerSync replicates from;
`PS_JWKS_URI` and `PS_ADMIN_TOKEN` are described in [SECRETS.md](SECRETS.md), with how the values get
here. Paths and tuning (`PS_MONGO_URI`, `PS_DATA_SOURCE_SSLMODE`) live in `docker-compose.vps.yml`.

## Monitoring

Check deployment status:

```bash
# View running containers
docker compose -f docker-compose.vps.yml ps

# View logs
docker compose -f docker-compose.vps.yml logs powersync-prod
docker compose -f docker-compose.vps.yml logs nginx

# Test connectivity
curl -f https://sync.grnyte.rocks/probes/liveness

# PowerSync diagnostics (replication lag, errors). nginx refuses /api/admin/ from outside, so ask from inside.
docker exec powersync-prod node -e "fetch('http://localhost:8080/api/admin/v1/diagnostics', { method: 'POST', headers: { authorization: 'Bearer ' + process.env.PS_ADMIN_TOKEN, 'content-type': 'application/json' }, body: '{}' }).then((r) => r.text()).then(console.log)"
```

### Sync health

`sync-health-prod` runs `powersync/health.mjs`, which asks the diagnostics API with `PS_ADMIN_TOKEN`
(from `.env.health`, nothing else) at most once per `CACHE_MS` (15 s), concurrent requests sharing
one call, and serves the verdict at `https://sync.grnyte.rocks/health/sync`: 200 when healthy, 503
when any error list holds a fatal error (warnings pass), replication lag passes `MAX_LAG_BYTES`,
`wal_status` is `unreserved` or `lost`, `safe_wal_size` is under `MIN_SAFE_WAL_BYTES` (128 MiB, a quarter of prod's 512 MB cap), the
last checkpoint is missing or older than `MAX_CHECKPOINT_AGE_MS`, diagnostics refuses the token
(reason `unauthorized`), or it does not answer within 5 s (reason `unreachable`). The body is
`status`, `reasons`, `lagBytes`, `safeWalSize`, `walStatus`, `lastCheckpoint`, `errorCount` and the service `version`, never
the token, URIs or table names. Upptime polls it once `sync.grnyte.rocks` has DNS and a certificate,
and app admins read it in Settings > Sync health.

```bash
curl -s -w ' %{http_code}\n' https://sync.grnyte.rocks/health/sync
```

Locally, against the local service (its token is `local-admin`), then set
`SYNC_HEALTH_URL=http://localhost:58101/health/sync` in `.env.local` (Vite loads it after `.env`, and
`npm run secrets:pull` never rewrites it; restart the dev server) for the Settings screen:

```bash
POWERSYNC_URL=http://localhost:58100 PS_ADMIN_TOKEN=local-admin PORT=58101 node deployment/powersync/health.mjs
curl -s -w ' %{http_code}\n' http://localhost:58101/health/sync
```

`powersync-compact-prod` compacts bucket storage hourly; its log is the place to look when MongoDB
grows.

## Troubleshooting

### Common Issues

1. **Environment variables not loaded**: Ensure `.env.prod` exists and contains the `PS_*` variables
2. **Network conflicts**: Clean up with `docker network prune -f`
3. **SSL certificate issues**: Check certbot logs with `docker compose logs certbot`
4. **PowerSync health checks failing**: Check individual container logs and `/health/sync`

### Reset Deployment

```bash
# Complete reset: drops MongoDB's bucket storage, so every device syncs from scratch
docker compose -f docker-compose.vps.yml down -v --remove-orphans
docker network prune -f
```

## Database backups

The prod database is dumped nightly to this VPS by `.github/workflows/backup-db.yml`, thirty days
deep under `~/backups/grnyte`. Restoring one is [RESTORE.md](RESTORE.md).

## Auth (GoTrue) settings

Sign-up, codes and account changes depend on GoTrue switches as much as on code. `npm run check:prod`
asserts every row below but the templates (`deployment/authConfig.ts`), reading the Management API
with `SUPABASE_PROJECT_REF` and a read-only `SUPABASE_ACCESS_TOKEN`; without them it fails.

GoTrue version: `GOTRUE_CONTRACT_VERSION` in `deployment/authConfig.ts` is the newest release the tests passed on.
Hosted projects run Supabase's own version; this pin is for self-hosted stacks.

| Setting                          | Hosted (dashboard or Management API)                                                              | Self-hosted env                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Before-user-created hook         | `hook_before_user_created_enabled`, URI `pg-functions://postgres/public/before_user_created_hook` | `GOTRUE_HOOK_BEFORE_USER_CREATED_ENABLED=true`, `_URI` as hosted             |
| Email code length                | `mailer_otp_length` = 8                                                                           | `GOTRUE_MAILER_OTP_LENGTH=8`                                                 |
| Email code lifetime              | `mailer_otp_exp` = 600                                                                            | `GOTRUE_MAILER_OTP_EXP=600`                                                  |
| Secure email change (both codes) | `mailer_secure_email_change_enabled` = true                                                       | `GOTRUE_MAILER_SECURE_EMAIL_CHANGE_ENABLED=true`                             |
| Secure password change           | `security_update_password_require_reauthentication` = true                                        | `GOTRUE_SECURITY_UPDATE_PASSWORD_REQUIRE_REAUTHENTICATION=true`              |
| Password changed notice          | `mailer_notifications_password_changed_enabled` = true                                            | `GOTRUE_MAILER_NOTIFICATIONS_PASSWORD_CHANGED_ENABLED=true`                  |
| Email changed notice             | `mailer_notifications_email_changed_enabled` = true                                               | `GOTRUE_MAILER_NOTIFICATIONS_EMAIL_CHANGED_ENABLED=true`                     |
| Refresh token rotation           | `refresh_token_rotation_enabled` = true, `security_refresh_token_reuse_interval` = 10             | `GOTRUE_SECURITY_REFRESH_TOKEN_ROTATION_ENABLED=true`, `_REUSE_INTERVAL=10`  |
| Access token lifetime            | `jwt_exp` = 3600                                                                                  | `GOTRUE_JWT_EXP=3600`                                                        |
| Email rate limit                 | `rate_limit_email_sent` at least 30 an hour (custom SMTP)                                         | `GOTRUE_RATE_LIMIT_EMAIL_SENT=30`                                            |
| Email provider                   | `external_email_enabled` = true                                                                   | `GOTRUE_EXTERNAL_EMAIL_ENABLED=true`                                         |
| Confirmation required            | `mailer_autoconfirm` = false                                                                      | `GOTRUE_MAILER_AUTOCONFIRM=false`                                            |
| Phone and anonymous sign-up      | `external_phone_enabled` = false, `external_anonymous_users_enabled` = false                      | `GOTRUE_EXTERNAL_PHONE_ENABLED=false`, `_ANONYMOUS_USERS_ENABLED=false`      |
| Public sign-up                   | `disable_signup` = false, set LAST, once the hook is confirmed active                             | `GOTRUE_DISABLE_SIGNUP=false`                                                |
| Apple provider (ID tokens)       | `external_apple_enabled` = true, `external_apple_client_id` = `<APPLE_SERVICES_ID>` first         | `GOTRUE_EXTERNAL_APPLE_ENABLED=true`, `_CLIENT_ID` as hosted                 |
| Google provider (ID tokens)      | `external_google_enabled` = true, `external_google_client_id` = the web client ID first           | `GOTRUE_EXTERNAL_GOOGLE_ENABLED=true`, `_CLIENT_ID` as hosted                |
| Nonce check                      | `external_google_skip_nonce_check` = false (the API has no Apple switch)                          | `GOTRUE_EXTERNAL_APPLE_SKIP_NONCE_CHECK=false`, `_GOOGLE_` the same          |
| Manual linking (unlink)          | `security_manual_linking_enabled` = true                                                          | `GOTRUE_SECURITY_MANUAL_LINKING_ENABLED=true`                                |
| Identity linked/unlinked notices | `mailer_notifications_identity_linked_enabled`, `_unlinked_enabled` = true                        | `GOTRUE_MAILER_NOTIFICATIONS_IDENTITY_LINKED_ENABLED=true`, `_UNLINKED_` too |
| Mail templates and subjects      | `push-templates.ts` after `PUBLIC_ORIGIN=https://grnyte.rocks npm run generate -w @grnyte/web`    | `GOTRUE_MAILER_TEMPLATES_*` URLs and `GOTRUE_MAILER_SUBJECTS_*`              |

grnyte runs the provider code flow itself and hands GoTrue only the ID token, so GoTrue reads no
provider secret or redirect URI; the second local stack sets placeholders for both
(`GOTRUE_EXTERNAL_<PROVIDER>_SECRET`, `_REDIRECT_URI`) and local client IDs. `GET /auth/v1/settings`
then lists `apple` and `google` as `true`. The Apple private relay settings belong to
`add-social-sign-in`. The hook refuses every email
sign-up without grnyte's `SIGNUP_MARKER`, so opening `disable_signup` before the hook is active
would let the publishable key create accounts past the bot checks. The hook does not run for admin
creates (GoTrue `v2.197.0`), so the marker on `admin.createUser` is bookkeeping, not a guard.

GoTrue fetches self-hosted templates as URLs. The branch's second local stack
(`<second stack>/`) serves `apps/web/emails/gotrue/` from an `nginx:alpine` container named
`grnyte-mail-templates`; re-copy `subjects.json` into its override after the templates change.

GoTrue's per-IP limits count each person only because grnyte forwards `getClientAddress()` as
`sb-forwarded-for`. On Vercel that is the real client. Any other host runs `adapter-node` behind a
proxy and must set `ADDRESS_HEADER` (and `XFF_DEPTH` for `X-Forwarded-For`) to the header that proxy
sets, or every person shares the proxy's address in GoTrue's limits.

Measured on prod on 2026-11-24 (GoTrue `v2.198.0`, before sign-up opened), with throwaway accounts
deleted afterwards. Wrong reset codes through `confirmResetCode` from one client, at most 4 per
address over 8 addresses, got GoTrue's 429 at call 31. A right code for another address from a
second network then confirmed. Wrong passwords through `signIn` for one account got the 429 at call
33, and the right password for another account from a second network then signed in.

### New GoTrue version

grnyte relies on GoTrue behaviours that no release promises (an admin password update mails nothing
and ends every session, the email change order, the send-wait message, and more). They are pinned
in `src/lib/auth/session/gotrue/gotrue.contract.server.test.ts`, each test naming the grnyte code that depends on
it. Hosted Supabase upgrades GoTrue without notice, so `.github/workflows/gotrue-release.yml` looks for a new release
every day and runs every suite that needs GoTrue against it (`ci/gotrue.sh`, a throwaway stack in Docker):

- **They pass:** it opens a pull request that raises `GOTRUE_CONTRACT_VERSION`. Read the release notes and merge.
- **They fail:** it opens an issue with the failing tests. For each one, fix the grnyte code its comment names (and the
  design note behind it) and change the test. Until hosted GoTrue moves, both must hold on the old and the new release,
  so run `ci/gotrue.sh` with the new version and with the hosted one. Once both pass, raise `GOTRUE_CONTRACT_VERSION` in
  the same commit.

The workflow runs from `main`. It can open pull requests only while "Allow GitHub Actions to create and approve pull
requests" is on (repository Settings > Actions > General). GitHub turns the schedule off after 60 days without a commit.

`npm run check:prod` reads `/auth/v1/health` and fails only when hosted GoTrue is newer than the tested release. The
hosted project then runs untested code: run `ci/gotrue.sh <version>` at once and treat failures as live bugs.

### Sign in with Apple and Google

grnyte runs each provider's code flow on its own server (`src/lib/auth/oauth/`) and reads six
variables from `$env/dynamic/private`: `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`,
`APPLE_SERVICES_ID`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (`deployment/SECRETS.md`), plus
`PUBLIC_ORIGIN`, which builds the one return URL per provider. A provider with any variable empty,
or a request on another origin, is not offered. Web and the later app share the return URL:

- `https://<PUBLIC_ORIGIN>/auth/callback/apple` (Apple posts it, `response_mode=form_post`)
- `https://<PUBLIC_ORIGIN>/auth/callback/google`

Set up in this order, because Apple enrollment and Google verification take the longest. Each
deployed origin needs its own return URLs. The steps use the prod origin `https://grnyte.rocks`.

#### 1. Apple: join the Developer Program

1. Turn on two-factor authentication for the Apple Account you will use (iPhone: Settings > your
   name > Sign-In & Security). Its first and last name must be your legal name, or approval waits.
2. Enroll at <https://developer.apple.com/programs/enroll/> ("Start your enrollment") or in the
   Apple Developer app on an iPhone or Mac. Choose Individual / Sole Proprietor. Your legal name
   becomes the seller name shown in the App Store.
3. Accept the Program License Agreement and pay the fee (99 USD a year; checkout shows the local
   price). Apple asks for a card in your own name that can be charged in USD.
4. Wait for the confirmation email. If none arrives within 24 hours, contact Apple through
   <https://developer.apple.com/contact/>.
5. Sign in at <https://developer.apple.com/account>. Membership details shows your Team ID (10
   characters). That is `APPLE_TEAM_ID`.

#### 2. Apple: App ID, Services ID and key

All three live under Certificates, Identifiers & Profiles (<https://developer.apple.com/account/resources>).

1. App ID: Identifiers > the + button > App IDs > Continue > App > Continue.
   - Description `grnyte`. Bundle ID: Explicit, `rocks.grnyte` (the native app will use it).
   - Under Capabilities, tick Sign in with Apple, click Configure, choose primary App ID (not
     grouped), leave the notification endpoint empty, Save.
   - Continue > Register.
2. Services ID: Identifiers > + > Services IDs > Continue.
   - Description `grnyte` (Apple shows it on the sign-in sheet and in its mails), identifier `rocks.grnyte.web`. That is `APPLE_SERVICES_ID`.
   - Continue > Register, then open the new Services ID from the list.
   - Tick Sign in with Apple, click Configure, primary App ID `rocks.grnyte`.
   - Website URLs: the domain `grnyte.rocks` (no `https://`) and the return URL
     `https://grnyte.rocks/auth/callback/apple`. Add the ngrok domain and its return URL for local
     tests. Apple needs no verification file on the server.
   - Done > Continue > Save.
3. Key: Keys > the + button.
   - Key Name `grnyte sign in`. Tick Sign in with Apple, click Configure, pick `rocks.grnyte`, Save.
   - Continue > Confirm > Download. Apple offers the `AuthKey_<KEY_ID>.p8` file once only. Keep it
     in the password manager.
   - The Key ID (10 characters, also in the file name) is `APPLE_KEY_ID`.
4. `APPLE_PRIVATE_KEY` is the `.p8` on one line with a literal `\n` between lines. The app turns
   them back into line breaks, and `secrets:pull` skips a value with real newlines:

   ```bash
   awk 'NF {printf "%s\\n", $0}' AuthKey_<KEY_ID>.p8
   ```

The app mints a 5-minute client secret from this key per sign-in, so nothing expires on a schedule.

#### 3. Apple: private relay mail

People who hide their email get an `@privaterelay.appleid.com` address. Mail to it bounces until
you register who sends it.

1. Certificates, Identifiers & Profiles > Services > Sign in with Apple for Email Communication >
   Configure.
2. Email Sources > + > `grnyte.rocks, send.grnyte.rocks` > Next > Register. The first is the
   From domain of `RESEND_SENDER_EMAIL`. The second is where bounces go: Resend > Domains >
   `grnyte.rocks` lists its MX and SPF records under the name `send`.
3. Both rows must show a passed SPF check. If one fails, fix its SPF TXT record and check again.

#### 4. Google: project, branding and client

In the Google Cloud console (<https://console.cloud.google.com>), signed in with the account that
will own the app. None of this needs a billing account: skip the free trial. A refused billing
sign-up (`OR_BACR2_59`) blocks nothing here.

1. Project picker in the top bar > New project > name `grnyte` > Create, then select it.
2. Prove you own the domain: in Search Console (<https://search.google.com/search-console>) add a
   Domain property `grnyte.rocks` and add the TXT record it shows to DNS. Use the same account.
3. Google Auth Platform (<https://console.cloud.google.com/auth/overview>) > Get started: app
   name `grnyte`, your support email, Audience External, your contact email, agree > Create.
4. Branding (<https://console.cloud.google.com/auth/branding>):
   - Logo: square PNG, 120x120 px, under 1 MB.
   - Authorized domains: `grnyte.rocks`. Add it before the links below, which must sit on it.
   - Home page `https://grnyte.rocks`, privacy policy `https://grnyte.rocks/legal/privacy`, terms
     `https://grnyte.rocks/legal/terms`. Save.
5. Data Access (<https://console.cloud.google.com/auth/scopes>) > Add or remove scopes > tick
   `openid` and `.../auth/userinfo.email` > Update > Save. Both are non-sensitive, so the app needs
   no data access verification.
6. Clients (<https://console.cloud.google.com/auth/clients>) > Create client:
   - Application type Web application, name `grnyte web`.
   - Authorized JavaScript origins: leave empty, the flow runs on the server.
   - Authorized redirect URIs: `https://grnyte.rocks/auth/callback/google`, plus the ngrok one for
     local tests.
   - Create. Copy the client ID (`GOOGLE_CLIENT_ID`) and the secret (`GOOGLE_CLIENT_SECRET`) now:
     Google shows the secret once. A lost one is replaced with Add secret on the client.
   - A new or changed redirect URI takes 5 minutes to a few hours to work.
7. Audience (<https://console.cloud.google.com/auth/audience>) > Publish app > Confirm. The status
   becomes In production.
8. Branding > Verify branding. Without it the consent screen shows the domain, not the name and
   logo. The check usually takes minutes. At Ready to publish, click Publish branding within 7 days.

#### 5. Store the six values

Put `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`, `APPLE_SERVICES_ID`, `GOOGLE_CLIENT_ID`
and `GOOGLE_CLIENT_SECRET` into Bitwarden `grnyte-prod`, sync Vercel and redeploy
(`deployment/SECRETS.md`, "Rotating"). `grnyte-dev` gets them only once a dev origin is registered
as above.

#### 6. Supabase: turn the providers on

Hosted dashboard, Authentication > Sign In / Providers
(<https://supabase.com/dashboard/project/_/auth/providers>):

1. Apple: enable. Client IDs `rocks.grnyte.web`, the Services ID first (the native app adds
   `rocks.grnyte` after it). Leave the OAuth secret empty: grnyte hands GoTrue only the ID token. If
   the dashboard will not save without one, mint a 6-month secret once and let it lapse.
2. Google: enable. Client IDs: the web client ID first. Skip nonce check off. Leave the secret
   empty, or paste `GOOGLE_CLIENT_SECRET` if the dashboard insists.
3. Turn on manual linking (Supabase's docs place it with the provider settings).
4. Turn on the "Sign-in method linked" and "Sign-in method removed" security notifications
   (Authentication > Emails).

Supabase's docs name the settings in 3 and 4 but not where the toggles sit. If they moved, the
Management API names in the table above are the ground truth.

#### 7. Check it

`npm run check:prod` (needs `SUPABASE_PROJECT_REF` and `SUPABASE_ACCESS_TOKEN`) asserts the provider
rows of the table above and that the deployed `/auth/signin` offers each button. A provider with no
client ID and off in GoTrue only warns; one half set up fails.

**ngrok for local Apple.** Apple accepts only https return URLs on a registered domain, and Kit
checks the `form_post`'s origin only in a built server. Reserve an ngrok static domain
(`<name>.ngrok-free.app`, allowed in `vite.config.ts`), register its return URLs as above, then:

```bash
PUBLIC_ORIGIN=https://<name>.ngrok-free.app npm run build -w @grnyte/web   # static, so it moves the build's mail links too
npx vite preview --port 4173
ngrok http --url=<name>.ngrok-free.app 4173
```

Never test the Apple return under `npm run dev -w @grnyte/web`, where Kit checks no origin.

**Apple's account notifications.** grnyte takes Sign in with Apple's server-to-server notifications
at `/api/webhooks/apple/sign-in` (forwarding off and on, consent revoked, Apple ID deleted). After the
deploy that ships the endpoint, never before (a notification sent earlier is lost):

1. Apple Developer, Certificates, Identifiers & Profiles, Identifiers, the App ID (`rocks.grnyte`),
   Sign in with Apple, Configure: set Server-to-Server Notification Endpoint to
   `https://<prod origin>/api/webhooks/apple/sign-in`. For local testing, the ngrok static domain's
   same path instead, set back afterwards.
2. Watch `auth_events` for `apple_notification` rows (their `detail` says the type and outcome) and
   `apple_notification_invalid` (alerts admins on a spike). A wrong `APPLE_SERVICES_ID` or audience
   refuses every notification silently: only the console warns.

The URL is registered at Apple, so the route never moves.

**The development app on a developer's stack.** "grnyte dev" (`rocks.grnyte.dev`) signs in against a
developer's local stack only, through its ngrok domain. Prod never lists it. Once per developer stack:

1. Apple Developer, Identifiers: a second App ID `rocks.grnyte.dev` with Sign in with Apple grouped under
   the primary App ID `rocks.grnyte`, plus Associated Domains and Push Notifications.
2. The stack's GoTrue: add `rocks.grnyte.dev` to the Apple client IDs, after the Services ID and
   `rocks.grnyte`.
3. Firebase: a second Android app with the package `rocks.grnyte.dev` in the same project.
4. The web app's `.env`: `APP_BUNDLE_IDS=rocks.grnyte,rocks.grnyte.dev`. The link files, the Apple audience
   checks and the Android return of `oauth/start` then accept both apps.

### Migrating hosted databases only at release

Hosted projects are migrated with `npm run migrate -w @grnyte/web` from the merged branch at release, never from a
feature branch. Drizzle applies only migrations newer than the last one a database recorded, so a
database migrated early from a branch would silently skip another branch's migration that was
generated earlier but merged later. Migrations are regenerated last on a branch, just before it
merges, so their numbers follow whatever merged first. The release order for the auth changes:
migrate, deploy the app, push the code templates, enable the hook and the switches above, then
`disable_signup=false` last and `npm run check:prod`.

### Upgrading the shared local stack

After the release, from the main checkout only, as its own announced step: bump
`<shared stack>/docker-compose.yml` to the GoTrue pin and env above, then migrate the
shared dev database. Never from a worktree: pointing the shared stack at a hook that exists only in a
worktree's database, or bumping its version, breaks every other session.

### Support runbooks

**Dead old mailbox.** A secure email change needs a code from the old address, which no longer
receives mail.

1. Verify ownership from inside the account: give the person a one-time phrase, have them send it
   through in-app feedback while signed in, and check the feedback row's `created_by` is that
   account (`select created_by from feedback where body like '%<phrase>%'`). Nothing else counts:
   regions, ascents and anything else other members of their regions can see is no proof. A person
   who cannot sign in at all (Apple only, Apple ID deleted) cannot be verified: say so and change
   nothing.
2. Change the address by hand with the admin API:
   `updateUserById(id, { email: '<new address>', email_confirm: true })`.
3. The person uses forgot password at the new address.

**Lost provider account.** The person can no longer use the Apple or Google account they sign in
with.

1. Verify ownership the same way.
2. Change the address by hand to one they control, as above.
3. The person uses forgot password at that address to add a password.
