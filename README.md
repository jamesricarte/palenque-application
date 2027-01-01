# Palenque

Palenque is a local-market ordering platform with consumer/vendor mobile, rider mobile, admin web, and server applications maintained in one pnpm workspace.

## Table of Contents

- [Installation](#installation)
- [Vendor application admin](#vendor-application-admin)
- [Local mobile OAuth](#local-mobile-oauth)
- [Usage](#usage)
- [Contributing](#contributing)
- [License](#license)

## Installation

Install the workspace dependencies from the repository root with Node.js 22.13 or newer and pnpm 11.25:

```sh
pnpm install
```

Applications live under `apps/`, shared packages live under `packages/`, and Supabase migrations, functions, and storage assets remain in `supabase/`. Start an individual application with `pnpm dev:mobile`, `pnpm dev:rider`, `pnpm dev:admin`, or `pnpm dev:server`. Use `pnpm build`, `pnpm typecheck`, `pnpm lint`, and `pnpm test` to run workspace tasks through Turborepo.

The rider application in `apps/rider/` is currently a local UI preview. It opens directly to the rider dashboard and uses sample rider, delivery, and earnings data without authentication or backend connections.

## Vendor application admin

The React portal lives in `apps/admin/` and uses the same Supabase project as the mobile app. Apply the local migrations, then start the Edge Function and the React development server in separate terminals.

```sh
supabase migration up --local
supabase functions serve admin-vendor-applications
```

```sh
cp apps/admin/.env.example apps/admin/.env.local
pnpm dev:admin
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `apps/admin/.env.local` using the local API URL and publishable key from `supabase status`. Open [the local admin portal](http://127.0.0.1:5173) and sign in with the SMS code for a provisioned phone account.

An operator with database administration access can assign the existing `admin` role to a registered user's UUID in `public.user_roles`. For SQL Editor provisioning, substitute the verified ID from `public.users` in this statement. Application clients cannot change role assignments or role definitions.

```sql
insert into public.user_roles (user_id, role_id)
select '<admin-auth-user-id>'::uuid, role.id
from public.roles as role
where role.name = 'admin'
  and not exists (
    select 1 from public.user_roles as assignment
    where assignment.user_id = '<admin-auth-user-id>'::uuid
      and assignment.role_id = role.id
  );
```

For a hosted rollout, apply the migration to the linked Supabase project, deploy `admin-vendor-applications`, and enable SMS delivery for the provisioned admin phone. Build the portal with `pnpm --filter palenque-admin build` using the hosted API URL and publishable key. Serve `apps/admin/dist/` with an SPA fallback to `index.html` so application detail links open directly. Keep the service-role key in the Edge Function environment.

The admin portal subscribes to Supabase Realtime Postgres Changes for vendor applications. Apply `20261206030000_admin_vendor_applications_realtime.sql` to enable the publication and administrator read policy. New submissions notify signed-in admins, and application changes refresh the current list and details. The Refresh button remains available when live updates are interrupted.

## Local phone authentication

Use the local Supabase instance for mobile registration and login. Restart an existing stack to reload its SMS settings, then apply pending migrations.

```sh
supabase stop
pnpm supabase:start
supabase migration up --local
```

`pnpm supabase:start` starts the local stack and restores the repository-backed Storage assets after it is ready.

With the `+63` country code selected, enter `9171234567` and verify with `123456`. The other local test numbers and codes are in `[auth.sms.test_otp]` in `supabase/config.toml`. Supabase Auth handles the OTP verification and skips SMS delivery for those numbers. Add or change entries there and restart local Supabase to use them.

The country-code picker reads `public.country_calling_codes` and uses public objects from the `country-flags` bucket. The initial choice is Philippines (`PH`, `+63`). Run `pnpm storage:restore` if the repository-backed flag needs to be restored locally.

For a hosted release, configure a real SMS provider with phone signup and confirmation, apply the auth migrations, and upload the Philippine flag from `supabase/storage-assets/country-flags`. Keep the test OTP map and placeholder credentials in local development. Remove the legacy `generate-otp` and `verify-otp` functions from the hosted project when retiring the old app flow.

## Local mobile OAuth

Copy the environment templates and fill the root `.env` with the Google web client ID and secret, Facebook app ID and secret, and HTTPS Supabase callback URL. Register that same URL (ending in `/auth/v1/callback`) in Google and Facebook. For apps in development mode, use a Google test user or an account assigned a Facebook app role. The mobile environment uses only the reachable Supabase API URL and publishable key.

```sh
cp .env.example .env
cp apps/mobile/.env.example apps/mobile/.env.local
supabase stop
pnpm supabase:start
supabase migration up --local
```

The consumer/vendor application is `apps/mobile/`; `pnpm dev:mobile` starts Expo with a cleared cache. Run `pnpm --filter mobile android`, `pnpm --filter mobile ios`, or `pnpm --filter mobile web` to target a device or browser. In development, the mobile commands update the host in `EXPO_PUBLIC_SUPABASE_URL` in `apps/mobile/.env.local` to this machine's current network IPv4 address while preserving its port. The native commands build the app to register `palenque://auth/callback`. The app declares only the `palenque` custom scheme. Rebuild installed native apps after changing this setting; restarting Metro does not update their registered schemes. Start a fresh provider sign-in after a failed or expired attempt instead of reusing a browser callback link. The callback is already allowed by local Supabase. The provider callback uses the HTTPS tunnel.

Social registration pre-fills the provider email and collects first and last names manually. It verifies a mobile number before saving the profile. Returning social users with a verified mobile number sign in after Google or Facebook authorization. An existing mobile-only account with a phone number already in use continues to sign in by phone.

For a hosted rollout, apply the migrations and enable the Custom Access Token hook `public.require_social_phone_verification` in the Supabase dashboard. Deploy the updated `vendor-products` and `admin-vendor-applications` Edge Functions. Enable Google and Facebook with the hosted callback URL and allow `palenque://auth/callback` in Auth redirect settings. Allow the exact web callback URL ending in `/auth/callback` if deploying the Expo web build.

## Local schema and image storage migration

Use the project-local Supabase CLI 3.6.0, which supports the existing configuration. For an existing local Supabase project, apply the schema migration without resetting its data, then migrate category and market images:

```sh
supabase migration up --local
pnpm storage:migrate-categories --dry-run
pnpm storage:migrate-categories
pnpm storage:migrate-markets --dry-run
pnpm storage:migrate-markets
```

Migration `20261204010000_category_unit_integer_keys.sql` preserves category and unit names and existing product relationships while replacing name-based keys with integer IDs. Migration `20261204020000_lookup_id_column_order.sql` places `id` first in both lookup tables while retaining their data, sequences, constraints, grants, and policies. The storage commands move each category image to `categories/category-images/<id>/<id>.<extension>` and each market image to `markets/market-images/<id>/<id>.<extension>`. They preserve the original bytes, verify SHA-256 hashes before updating database paths, and remove the original objects through the Storage API. Each command saves its own retry journal under ignored `supabase/.temp/` and can be rerun after interruption. They accept only a loopback Supabase URL and use the local runtime service-role key; `LOCAL_SUPABASE_URL` and `LOCAL_SUPABASE_SERVICE_ROLE_KEY` can override local connection settings.

To migrate only existing market images, run the two `storage:migrate-markets` commands above; this updates image paths while preserving market IDs and other details.

For a fresh local reset, seeds already reference the new paths. Restore the repository-backed images after resetting:

```sh
supabase db reset --local
pnpm storage:restore
```

A reset replaces local database data; use the migration commands above to keep an existing project's rows.

The seed includes the local accounts, role assignments, approved vendor applications, vendors, and products. The image backups in `supabase/storage-assets/` include product photos at their original Storage paths. After a reset, run `pnpm storage:restore` to upload the backed-up files and verify their contents. Use `pnpm storage:restore --dry-run` to inspect the restore list first.

Hosted deployment also requires the SQL migration and updated `vendor-products` and `popular-vendors` Edge Functions. Migrate hosted images using separate tooling that performs the same upload, hash verification, database-path update, and original-file cleanup steps. The included storage migration scripts intentionally reject hosted URLs.

## Rider delivery workflow

The rider app uses Supabase phone OTP sign-in and a verified-phone registration endpoint that creates the rider role and profile. Apply the rider delivery migrations before starting either app, and serve or deploy both `rider-deliveries` and `vendor-deliveries` Edge Functions. The functions validate the caller and use restricted server operations for assignment, payments, and status changes.

Configure the rider's `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the same project as mobile. Run `pnpm dev:rider:android` from the workspace root to build and launch the Rider Android development client. If Mobile is already using port 8081, pass `-- --port 8082` to the workspace command. Both apps use the shared Expo launcher to update the host in their own `.env.local` during development while preserving the Supabase port. Native sessions are persisted with SecureStore. Production SMS delivery requires the project's configured SMS provider.

Delivery orders become offers when the vendor marks them ready. Every online rider can see the offer until one accepts it. Acceptance locks the delivery row and rejects a competing request. Declining hides the offer for that rider. Vendors record pickup payments and can complete pickup orders after handover. Riders record delivery pickup and cash payment before completion. Apply migrations and deploy both functions separately to each hosted environment.

The marketplace Realtime migration adds private database Broadcast channels for consumer orders, vendor orders and pending-order badges, and Rider deliveries and requests. The apps use these signals to refetch the affected data through the existing queries and APIs. They also catch up after reconnecting or returning to the foreground. Rider shows a foreground delivery request modal across signed-in screens. A rider can accept, decline, or minimize it. After ten seconds of inactivity the modal minimizes and the request stays in Home while it is available.

## Android notifications

Consumer and vendor notifications use separate inboxes and unseen counts. Riders receive new delivery-request alerts, and Supabase keeps their notification history. In-app history and realtime updates work independently of Android push permission. To enable Android push, turn on **Push notifications** in Profile or My Store and grant Android notification permission. The setting applies to that account on the current installation.

### Firebase and Expo

1. In Firebase project `palenque-c4002`, enable FCM v1 and register Android apps for `com.palenque.mobile` and `com.palenque.rider`. Use the matching public `google-services.json` for each build.
2. Both Android application IDs use the `palenque-mobile/palenque` EAS project. Upload the Firebase service-account JSON under the FCM v1 credentials for each Android application ID. Keep the service-account JSON outside the repository.
3. Enable Enhanced Push Security for the Expo project. Generate an Expo access token with access to the project and configure it in the Supabase Edge Function environment as `EXPO_ACCESS_TOKEN`. See [Expo's instructions for sending notifications](https://docs.expo.dev/push-notifications/sending-notifications/) and [FCM credentials setup](https://docs.expo.dev/push-notifications/fcm-credentials/).
4. Rebuild both Android development clients using the native `android` commands or the configured EAS development builds. Install them on a physical Android device with Google Play services. In Expo Go, remote notifications are unavailable.

### Worker and scheduler

For local development, put `EXPO_ACCESS_TOKEN` and `PUSH_WORKER_SECRET` in the ignored `supabase/functions/.env`. Generate the worker secret with `openssl rand -hex 32`. Use `pnpm supabase:start` to start Supabase, configure the two push worker Vault entries, and restore Storage. This also recreates the entries after `supabase stop --no-backup`. Run `pnpm supabase:push:vault` to restore just the Vault entries on an already running local stack. Restart the stack with `pnpm supabase:start` after changing either Edge Function secret so the runtime and Vault use the current settings.

For hosted Supabase, apply the migrations, deploy `mobile-push-worker`, and set both Edge Function secrets. Add these Vault entries through the dashboard or a trusted database connection:

| Vault name | Value |
| --- | --- |
| `mobile_push_worker_url` | The full Edge Function URL ending in `/functions/v1/mobile-push-worker`, reachable from Postgres. Use the hosted project API origin. The local bootstrap uses `http://supabase_kong_palenque:8000/functions/v1/mobile-push-worker`. |
| `mobile_push_worker_secret` | The same secret configured as `PUSH_WORKER_SECRET` in the Edge Function environment. |

The database queues jobs with the in-app notification and invokes the worker through `pg_net` after commit. Supabase Cron invokes the same worker every minute for due jobs, retrying temporary errors and checking Expo receipts. No separate worker or scheduler process is required when the Supabase stack includes its Edge Runtime and Cron. The worker uses Supabase's runtime-provided privileged credentials to claim and finish jobs. See [Supabase's scheduling documentation](https://supabase.com/docs/guides/functions/schedule-functions).

To smoke-test a configured installation, generate an event while the app is foregrounded, then repeat with the app in the background and normally closed. Tap the notification and verify that it opens the signed-in account's matching order, application, profile, or delivery request. Inspect the `mobile-push-worker` logs for credential errors. An accepted Expo receipt confirms that FCM accepted the notification. Device display is verified on the Android device.
