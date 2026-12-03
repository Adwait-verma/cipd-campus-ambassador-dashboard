# Campus Ambassador Programme launch handoff

Start with a limited Instagram tester pilot. A team member with Meta app admin access invites each eligible pilot account by its Instagram username. The ambassador accepts the invitation and connects Instagram from the portal. Host the production portal at `https://cipd.iiitd.ac.in/ambassador` on the existing website.

| Area | Team input or next step |
| --- | --- |
| Instagram pilot | Use the existing Meta app. Collect each pilot ambassador's professional Instagram username and track invite acceptance, consent and metrics verification. |
| Website | Use the existing domain and HTTPS. Prepare a prefix-aware build and update the existing Caddy route using server SSH and sudo access. |
| Privacy and deletion | Publish programme privacy and terms pages, add deletion instructions, and designate an owner for requests sent to `cipd@iiitd.ac.in`. |
| Email | Configure the approved sender `ipd.cp@iiitd.ac.in` with a Google Workspace app password or an IT-approved relay. Test delivery before enabling the queue. |
| Admin and support | Set `CiPD ADMIN` and `cipd@iiitd.ac.in`, verify the public number `+91 92177 23387` and save the supplied WhatsApp invite through Admin Settings. |
| Readiness | Complete one invited account's journey through scoring. Track Meta App Review separately for wider Instagram onboarding. |

## Manual Instagram pilot

Adwait handles the Meta Developer dashboard, Instagram tester invitations and
any Meta-side URL changes. The developer already has server access and handles
the portal code, deployment, policy pages and mail configuration. The developer
can use the existing server configuration for Instagram integration. Coordinate
callback changes with Adwait when moving the portal under `/ambassador`.

The developer should provide the final callback URL and public Privacy, Terms
and deletion URLs to Adwait, then test the portal with an account Adwait invited.

1. The ambassador registers using the Instagram username of the Business or Creator account they will use for posts. The supplied username appears separately from any verified connection in the admin profile and CSV.
2. The **Meta app administrator** opens **App roles** in the existing Meta app and invites that username as an **Instagram Tester**. The team has Meta Developer admin access.
3. The ambassador accepts in Instagram under **Apps and Websites**, returns to the portal, clicks **Connect Instagram**, signs in with the intended account, and grants the permissions. Track each account as invited, accepted, connected, or metrics verified.
4. Test a post from the connected account. Check its fetched metrics and campaign score. The portal keeps a registration pending until the Instagram connection is verified.

The preview already connected an invited account and fetched metrics. Standard Access applies to professional accounts the app owner owns or manages and has added to the app. Use invitations for eligible test accounts and keep the pilot within Meta's testing rules. Wider access for professional accounts the team does not own or manage requires Advanced Access for `instagram_business_basic` and `instagram_business_manage_insights`. Prepare reviewer access, a recording showing consent and fetched metrics, and successful API calls for each permission. After approval, verify with an account without a tester role. [Meta Instagram permissions](https://developers.facebook.com/documentation/instagram-platform/insights) · [App roles](https://developers.facebook.com/documentation/development/build-and-test/app-roles) · [App Review submission](https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide)

## Privacy terms and deletion

Publish the proposed pages or use existing IIIT-Delhi pages that apply to this programme. Verify each URL in a private browser window before saving it under **Meta App Settings → Basic**.

| Meta field | Planned URL |
| --- | --- |
| Privacy policy | `https://cipd.iiitd.ac.in/ambassador/privacy` |
| Data deletion instructions | `https://cipd.iiitd.ac.in/ambassador/privacy#data-deletion` |
| Terms of Service | `https://cipd.iiitd.ac.in/ambassador/terms` |

The privacy page should explain registration data, Instagram data, campaign metrics, access, retention and the programme contact. The team should assign someone to monitor `cipd@iiitd.ac.in`, verify requesters, record requests, remove or anonymise applicable data, handle exports and backups, and confirm completion. Determine the actual retention process before publishing a timeline. Disconnecting Instagram and leaving the programme are separate features.

If the Instagram Business Login setup requires a separate data deletion or deauthorization callback, confirm what the field expects and implement the documented HTTPS endpoint. The public instructions page is for the Basic settings instructions field. [Meta Basic Settings](https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings) · [Deletion callback](https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/data-deletion-callback)

## Website deployment

1. Add a Next.js base path for `/ambassador`. Audit browser redirects, API requests, assets, reset and welcome email links, callbacks, and the existing internal `/ambassador/*` routes. Start with `frontend/next.config.ts`, `frontend/src/lib/api.ts`, the auth pages, `backend/main.py` and `backend/notifications.py`.
2. Point `PUBLIC_FRONTEND_URL` and `FRONTEND_URL` to the mounted portal. With the current callback route, the expected public URI is `https://cipd.iiitd.ac.in/ambassador/api/ambassador/social-accounts/instagram/callback`. Verify it in the deployed build, then put the exact same value in `INSTAGRAM_REDIRECT_URI` and Meta.
3. Back up the ambassador database and existing Caddyfile. Route the exact `/ambassador` path and `/ambassador/*` to the ambassador frontend on the current HTTPS site. Preserve the prefix for the Next.js build and preserve the existing site's routes. Validate the whole Caddy config before reloading and test both sites afterward. [Deployment and rollback](README.md) · [Next.js base path](https://nextjs.org/docs/app/api-reference/config/next-config-js/basePath) · [Caddy route handling](https://caddyserver.com/docs/caddyfile/directives/handle)

The privacy and terms pages and the path-aware production build remain implementation work. The Docker preview on the server used an SSH tunnel and ngrok. Check which revision is running before assuming the latest commits are deployed.

## Official mail and administration

### Supplied programme details

| Setting | Value |
| --- | --- |
| Portal path | `https://cipd.iiitd.ac.in/ambassador` |
| Administrator name | `CiPD ADMIN` |
| Administrator login and public help email | `cipd@iiitd.ac.in` |
| Public help phone | `+91 92177 23387` |
| Only approved outgoing sender | `ipd.cp@iiitd.ac.in` |
| Mail provider | Google Workspace |
| SMTP server | `smtp.gmail.com` |
| SMTP port and encryption | `587` with STARTTLS |
| WhatsApp group invite | [Open the programme invite](https://chat.whatsapp.com/JDQZl2dTxyE3xisyzcor0D) |

Save the supplied group link through Admin Settings and verify it opens from an
ambassador account. Retain the existing Instagram integration values on the server.

- Use `ipd.cp@iiitd.ac.in` as the only outgoing sender. `python3 deploy/configure_sender.py` prepares the sender with automatic delivery paused. Use `--set-password` to enter the Google app password privately, or arrange a relay with IT if the college restricts app passwords. Keep existing Instagram and database values on the server. [Google Workspace SMTP](https://knowledge.workspace.google.com/admin/gmail/send-email-from-a-printer-scanner-or-app)
- Reload the backend and verify SMTP with `check_email.py`, then use its `--send-self` option to test receipt. Review the existing outbox and activation cutoff before enabling automatic delivery. Verify welcome and password reset email from the new address with controlled recipients.
- After applying the migration and rebuilding, run `deployment_finalize.py --current-admin-email <existing-admin-email>` interactively in the backend container. It changes the existing administrator to `CiPD ADMIN` and `cipd@iiitd.ac.in`, applies the support details, and prints a generated portal password. Record it privately. Use **Admin Settings** to enter the WhatsApp invite. Verify the join link from an ambassador account.

## Acceptance and developer handoff

- Test the existing CiPD homepage and portal over HTTPS without the laptop tunnel. Open the privacy, deletion and terms URLs while signed out.
- Register one pilot ambassador. Confirm the welcome email, password reset, support details, WhatsApp invite, and the supplied username in the admin CSV.
- Complete the manual tester invitation, acceptance, Instagram consent, test post and scoring. Check manual and hourly metrics refresh and that monthly reports wait for the required sync and rating updates.
- Give the coding assistant this handoff and the current checkout. Ask it to compare the server and repository, implement the pending work under `/ambassador`, verify the production build before editing Caddy, and report local checks, deployed checks, and pending Meta or programme-owner steps separately.
