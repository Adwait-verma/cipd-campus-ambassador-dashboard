# Campus Ambassador deployment handover

## Scope and current status

Deploy this checkout as a separate application. The existing live website uses
`cipd-backend-1`, `cipd-mongo-1` and `cipd-caddy-1`. Its Caddyfile is mounted from
`/home/iiitd/cipd/Caddyfile`; Caddy is on network `cipd_default` and owns ports 80/443.
These observations come from the supplied server output, not a server audit.

This package does not edit those containers, their Compose file, MongoDB, website
files or Caddy. The separate preview has been built and started on the college
server (as confirmed by supplied output). Public Caddy routing is not configured;
individual Instagram connection and metric fetching were confirmed in supplied
screenshots. Subsequent user acceptance confirmed manual batch sync, welcome
emails and campaign announcement delivery; test messages arrived in Spam.
The user also confirmed enabling hourly sync. The new portal path and a
real scheduled monthly report still require acceptance. Meta Advanced Access
is a separate track for onboarding beyond the eligible tester pilot.
The latest ambassador guidance/WhatsApp UI update has passed local checks;
its separate server update must be applied before those UI changes appear there.

The launch target is `https://cipd.iiitd.ac.in/ambassador`, on the existing
HTTPS hostname. Follow the [launch handoff](LAUNCH_HANDOFF.md) for the
required application changes, tester workflow and pilot checklist. The
frontend uses `NEXT_PUBLIC_BASE_PATH` at build time. Leave it empty for the
root-hosted SSH preview and set it to `/ambassador` for the public deployment.
Compose also accepts `AMBASSADOR_BASE_PATH` when `NEXT_PUBLIC_BASE_PATH` is
unset. The build includes the privacy and terms pages at the selected prefix.

## Architecture

### Programme finalisation settings

The approved help/admin email is `cipd@iiitd.ac.in`, support phone is
`+919217723387`, and administrator display name is `CiPD ADMIN`.
All outgoing messages use `cipd.ambassadors@gmail.com`. Run
`python3 deploy/configure_sender.py --set-password`
to enter the Gmail app password privately and pause delivery while configuring.
Recreate the backend and run `python check_email.py` inside it to verify the login. The check
also supports `--send-self` for an inbox test. Preserve the automatic email cutoff
when enabling mail. A queue waits for its own sender to be configured.

After upgrading the database/images, run `deployment_finalize.py` interactively
inside the backend with `--current-admin-email` set to the existing administrator
login. It keeps the existing user ID/history and changes the login, name and
support contact details. Save the private WhatsApp invite through Admin Settings.
A strong random portal password
is generated and shown only in that terminal. This password is separate from
the Google mailbox password/app password. Save it privately before closing.
Do not rerun this rotation casually: each successful run generates a new password.

Registration requires a supplied Instagram username, normalized without `@`.
It is stored separately from OAuth-verified account data and appears explicitly
as supplied in profiles and CSV exports. Existing members remain valid with an
empty supplied username; their connected verified accounts are unchanged.

Browser -> existing Caddy (/ambassador, /ambassador/*) -> ambassador frontend:3000
-> /ambassador/api/* -> backend:8000 -> separate PostgreSQL database. Next.js
removes /ambassador/api before forwarding to FastAPI, so backend routes are
unchanged. The production OAuth callback is
https://cipd.iiitd.ac.in/ambassador/api/ambassador/social-accounts/instagram/callback.
Verify it on the deployed build, then use that exact URL in both Meta and
INSTAGRAM_REDIRECT_URI. The underlying Instagram routes and token exchange are
preserved.
Authorization now requests both instagram_business_basic and
instagram_business_manage_insights (user-approved update on 2026-12-02).
Existing connections must reconnect to grant the insights permission.
No visitor browser calls the visitor's localhost.

Admin Sync now requests an immediate refresh even when an earlier failed request
has a normal retry delay. It still honors shared Meta/global/account cooldowns,
hourly request budgets and an in-progress sync lease. Background jobs and monthly
report refreshes retain ordinary retry delays; automatic refresh targets the
configured interval (60 minutes by default). Manual refresh does not enable the
background scheduler.

On Ambassador management, Sync all ambassadors appears beside Export CSV and
creates a durable job covering all eligible submissions across ambassadors and
active campaigns. On an ambassador profile, Sync all submissions creates a
separate job restricted to that ambassador's eligible posts across active campaigns.
Each submission's Sync now still refreshes only that post. Progress and
latest metrics are polled while it runs. Duplicate starts reuse the running job;
unfinished work resumes on the scheduler tick even if automatic hourly syncing
is disabled. Each affected campaign is recalculated after its job finishes.
Failed requests preserve stored metrics and remain visible for individual retry.
The status table shows the latest 200 submissions; the job targets all eligible
submissions, including those beyond that display limit.

Manual metric entry and its /admin/campaign-posts/{post_id}/verify endpoint are
removed. Historical snapshots are retained. Login, registration and password
reset include Show/Hide controls, and registration accepts an ordinary Email.
Hashtags are read from the admin's stored campaign.mandatory_hashtag; there is
no hardcoded #test hashtag. Edit the campaign to change its displayed hashtag.

Help & Contact displays the saved WhatsApp invite as a join button; welcome
emails include the invite when configured. WhatsApp itself handles joining and
any group approval. This does not automatically add members or send WhatsApp
messages. Ambassador metric views show the configured refresh schedule and
monthly report policy; campaign progress loads new stored results without a
manual refresh button. Monthly report preparation waits for required fresh
Instagram metrics and rating updates, retrying failures before queuing reports.
Closed campaign results remain fixed rather than fetching post-close metrics.

Only the frontend joins the existing Caddy network at publication. Backend and
database stay on the separate project network without published host ports.
The preview binds only 127.0.0.1:3100. No new listener binds ports 80 or 443.
Run exactly one backend instance/worker: it owns the background scheduler.

## 1. Prepare an isolated release directory

Use a separate checkout such as `/home/iiitd/cipd-ambassador`, not the existing
`/home/iiitd/cipd` directory. Transfer the agreed reviewed commit using Git or a
source archive. Do not copy Windows venv, node_modules, .next, local .env, or local
database contents. Record `git rev-parse HEAD` and keep the previous release.

All following shell commands run on Linux in the new checkout. Prefix Docker
commands with sudo when required by the server's Docker permissions.

Prefer building on an approved separate Docker machine and transferring Linux
images, so the build does not compete with the live site's memory/CPU. The build
commands below must not be run on the live server until the handler has checked
resource capacity and agreed the timing. If building elsewhere, use the same
RELEASE_TAG and export the two images with `docker image save -o ambassador-images.tar
cipd-ambassador-backend:TAG cipd-ambassador-frontend:TAG`, transfer the archive,
then use `docker image load -i ambassador-images.tar` on the server. Replace TAG
with the actual release tag. Transfer the source/configuration package too.

```sh
cp deploy/.env.example deploy/.env
chmod 600 deploy/.env
```

For a NEW preview with no existing configuration, instead run
`python3 deploy/prepare_preview.py`. It generates the three private keys locally,
keeps email/sync disabled and refuses to overwrite an existing deploy/.env. Do not
share the generated file or regenerate keys after storing Instagram tokens/data.

Fill deploy/.env privately. Generate distinct values for POSTGRES_PASSWORD and
JWT_SECRET with `openssl rand -hex 32` (run separately for each). Use hexadecimal
for the database password so URL encoding is unnecessary. Generate
TOKEN_ENCRYPTION_KEY using the backend image after the build below:

```sh
docker compose --env-file deploy/.env -f compose.ambassador.yml build
docker compose --env-file deploy/.env -f compose.ambassador.yml run --rm --no-deps backend python -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'
```

Paste that generated key into deploy/.env and preserve it with backups. Do not
rotate an existing encryption key or JWT secret casually. RELEASE_TAG should be
the commit ID for this release; image tags must be unique for rollback.

Email and Instagram syncing default OFF. Keep them off for initial testing.
Leave Instagram credentials blank until received privately from the app owner.
The frontend build downloads Google fonts, Node packages and base images; backend
build downloads Python packages. If the college blocks build downloads, build
Linux container images on an approved machine and transfer images, not Windows
build folders. Python packages are pinned in requirements.lock.txt to the tested
local environment; Linux image installation still requires verification.

Validate without displaying resolved secrets:

```sh
docker compose --env-file deploy/.env -f compose.ambassador.yml config --quiet
docker compose --env-file deploy/.env -f compose.ambassador.yml up -d --wait
docker compose --env-file deploy/.env -f compose.ambassador.yml ps
curl --fail http://127.0.0.1:3100/ambassador/login -o /dev/null
curl --fail http://127.0.0.1:3100/ambassador/privacy -o /dev/null
curl --fail http://127.0.0.1:3100/ambassador/api/health
```

For a root-hosted preview, omit the leading `/ambassador` from these three URLs.

The init service initializes a new empty database from the current schema without
demo users and records migration checksums. It refuses an existing untracked
database. Do not point it at the existing website database or import the local
test database. Older project databases require a separately reviewed migration.

Create the first admin interactively:

```sh
docker compose --env-file deploy/.env -f compose.ambassador.yml exec backend python deployment_admin.py
```

## 2. Preview without changing the live website

From your laptop, open an SSH tunnel and leave it running:

```sh
ssh -N -L 3100:127.0.0.1:3100 iiitd@192.168.1.78
```

Open http://localhost:3100/login for a root build or
http://localhost:3100/ambassador/login for a prefixed build. Verify login, register a test ambassador, help/contact,
settings, campaign preview/edit/archive, rankings and activity logs. New database
starts without historical campaigns or users. Set cipd@iiitd.ac.in as the support
contact in Admin Settings. Do not send announcements to real users during tests.

Configure SMTP privately. With delivery still disabled, check authentication and
send one test only to the sender mailbox:

```sh
docker compose --env-file deploy/.env -f compose.ambassador.yml exec backend python check_email.py
docker compose --env-file deploy/.env -f compose.ambassador.yml exec backend python check_email.py --send-self
```

SMTP outbound connectivity and credentials must work from this server; a successful
laptop test is insufficient. For Gmail use port 587 STARTTLS and an app password.

## 3. Existing website routing and Instagram

Use the current site's HTTPS and route the portal under `/ambassador`. In
deploy/.env set:

```sh
NEXT_PUBLIC_BASE_PATH=/ambassador
PUBLIC_FRONTEND_URL=https://cipd.iiitd.ac.in/ambassador
FRONTEND_URL=https://cipd.iiitd.ac.in/ambassador
INSTAGRAM_REDIRECT_URI=https://cipd.iiitd.ac.in/ambassador/api/ambassador/social-accounts/instagram/callback
```

Register the identical redirect URI in Meta (coordinate with the Meta app
administrator). A change to the base path needs a frontend rebuild; URL
changes need the backend recreated. See the [launch handoff](LAUNCH_HANDOFF.md)
for the tester steps.

Before editing routing, record the existing main-site HTTPS response and check its
home page/CMS. Back up the current Caddyfile while preserving permissions. Have
the website handler review the proposed merged file. Never replace existing site
blocks with our sample or remove the current /srv/frontend mount.

Join only the ambassador frontend to the existing network:

```sh
docker compose --env-file deploy/.env -f compose.ambassador.yml -f compose.ambassador.edge.yml config --quiet
docker compose --env-file deploy/.env -f compose.ambassador.yml -f compose.ambassador.edge.yml up -d --wait
```

Add a path-scoped route to a reviewed copy of the existing Caddyfile, inside the
existing `cipd.iiitd.ac.in` site block and before its other handlers.
[Caddyfile.example](Caddyfile.example) shows the full example, and
[Caddyfile.ambassador.example](Caddyfile.ambassador.example) shows just the handlers
to insert. They match both
`/ambassador` and `/ambassador/*` and uses `handle`, not `handle_path`, so the
prefix reaches the Next.js basePath build unchanged. Other paths, including
`/ambassadors`, stay with the existing site.
Validate the complete candidate with
the same Caddy image, modules, mounts and required environment as the live service
before installation. File locations/mounts must be confirmed before giving an
exact candidate-install command. After the reviewed file is installed, validate
again and gracefully reload (do not stop Caddy):

```sh
docker exec cipd-caddy-1 caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
# Run only if validation succeeded:
docker exec cipd-caddy-1 caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
```

Because Caddy has a file bind mount, ensure the container sees the edited contents
before validating. Replacing the host file inode can leave the old bind mount;
the handler should choose an installation method appropriate to that mount.
Never recreate the live Caddy container merely to try a configuration.

After updating deploy/.env, recreate our services using BOTH Compose files:

```sh
docker compose --env-file deploy/.env -f compose.ambassador.yml -f compose.ambassador.edge.yml up -d --wait
```

## 4. Acceptance before launch

- Main website home, its existing backend and CMS still behave as before.
- The portal HTTPS certificate, /ambassador/login and /ambassador/api/health
  work from outside college.
- Registration/login work, and admin/ambassador access remains separated.
- Confirm the login role tabs and password visibility controls work in a browser.
  A successful HTML response alone does not prove Next.js hydration worked. Keep
  the CMS's strict CSP scoped to non-portal paths and return exactly one
  Next.js-compatible CSP for portal responses; see the routing fragment above.
- Meta tester completes Instagram connect, returns to the portal, and syncs a
  genuine eligible post; missing metrics preserve the last successful values.
- With SMTP checked, set EMAIL_DELIVERY_ENABLED=true and EMAIL_AUTOSEND_AFTER to
  the actual activation timestamp (timezone included). Recreate our services.
  A new test registration receives one live welcome email. Check optional group
  invite, and a confirmed test campaign sends one email per intended recipient.
  Review older held mail rather than indiscriminately sending it.
- Test forgot-password delivery and one-use expiry. Links must use the HTTPS host.
- After OAuth succeeds enable INSTAGRAM_SYNC_ENABLED=true; check sync status and
  scheduled refresh. Monthly report generation must be tested with controlled
  recipients/data, not a mass send. Leave disabled features off until verified.
- Check logs without publishing credentials/tokens. Containers healthy and disk,
  memory, email failure counts monitored. Add the CMS link only after acceptance.

## Backups, upgrades and rollback

Back up deploy/.env securely and PostgreSQL before each upgrade. From Linux:

```sh
mkdir -p deploy/backups
chmod 700 deploy/backups
umask 077
docker compose --env-file deploy/.env -f compose.ambassador.yml exec -T db pg_dump -U ambassador -d cipd_ambassadors -Fc > deploy/backups/ambassador-before-upgrade.dump
test -s deploy/backups/ambassador-before-upgrade.dump
docker compose --env-file deploy/.env -f compose.ambassador.yml exec -T db pg_restore --list < deploy/backups/ambassador-before-upgrade.dump > /dev/null
```

Use a timestamped backup filename in actual operations. Keep encrypted off-server
copies and test restoring to a separate database; listing an archive is not a full
restore test. Do not use PowerShell binary redirection for this dump command.

For upgrades, record old image tags, back up, review migrations and build a new
RELEASE_TAG. Keep email/sync off during migration testing. Stop ONLY this project's
frontend/backend during database upgrades if a migration affects running code;
run its init service once, then start with both Compose files and verify. Do not
scale backend beyond one process. Never alter an already recorded migration.

For a routing problem, restore the backed-up complete Caddyfile using the reviewed
mount-safe procedure, validate, and reload. Removing only the
`@ambassador_portal` matcher and its `handle` block also returns `/ambassador`
traffic to the main site. To keep using the SSH preview after a rollback, leave
the ambassador services running without compose.ambassador.edge.yml. For application rollback, select the
previous frontend/backend images. If schema compatibility is uncertain, stop only
the ambassador services and restore its backup into a separate database before
switching. Database restore overwrites data; review exact target before doing it.

Do not run the existing website's compose down, docker system prune, volume prune,
or down -v. Our database volume must survive application replacement. No deployment
can be guaranteed fault-free; isolation, preview, validation and tested rollback
reduce the risk to the live website.

References: https://docs.docker.com/compose/how-tos/production/ and
https://caddyserver.com/docs/command-line#caddy-validate
