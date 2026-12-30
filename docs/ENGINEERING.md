# UnWind Engineering Guidance

This document is authoritative for implementation, platform, development,
and tooling constraints. Product behavior belongs in `PRODUCT_SPEC.md`;
navigation in `NAVIGATION.md`; visual rules in `DESIGN_SYSTEM.md`; conceptual
data structures in `DATA_MODEL.md`.

## Platform

- Current product target: iOS and Android.
- Expo Go/native mobile behavior is authoritative for current UI development.
- Web may be useful for development but is not a current release target.

## Application implementation

- Use React Native, Expo, Expo Router, and TypeScript.
- Keep application code strictly typed; avoid `any`.
- Avoid `@ts-ignore` unless separately justified.
- Use typed mock data before backend integration.
- Keep routes thin and reusable UI in `src/components`; put types in
  `src/types`.
- Use existing theme tokens and shared UI conventions rather than duplicating
  components.

## Mock-data boundary

Mocks stand in for future backend data and should preserve conceptual
relationships described in `DATA_MODEL.md`. Do not build disposable
synchronization systems between unrelated mock arrays merely to simulate a
future database.

## Accessibility

Recurring controls should provide useful accessibility labels and adequate
touch targets. Difficulty and completion should be conveyed semantically,
not solely through color. Decorative graphics and textures should be excluded
from accessibility and interaction.

## Backend boundary

The current UI milestone defers:

- application data integration and live persistence
- Real completion synchronization
- Functional filtering where it is not yet implemented
- password recovery and profile editing
- application-data loading

Registration, required email verification, and initial profile setup are
implemented with Supabase Auth and the account-setup RPC. This does not replace
mock application data or authorize normal data loading.

## Backend security boundary

UnWind requires an authenticated account for application data. When Supabase
integration begins, `anon` must receive no application-table access; community
reads are for authenticated non-owners of eligible content. Do not connect
application screens to database tables until RLS is enabled and tested.

Use the authenticated user's identity for owner policies. Never trust a
client-supplied moderator/admin flag. The Supabase `service_role` bypasses RLS,
is server-only, and must never be embedded in Expo configuration or application
code. Its access to current application tables and trusted RPCs is explicitly
managed by migrations; do not rely on Supabase default privileges. Trusted
moderation, archival, account lifecycle, and Stats operations belong behind
trusted server/database administration; no moderator UI or client role is
required.

RLS restricts rows, not individual writable columns. Use restricted column
grants and/or controlled database functions for profile fields, publication
lifecycle, author abandonment, and moderator-only archival fields. Client
writes to `user_patterns`, `user_tutorials`, and `history_items` must go through
transactional functions that preserve current-state/History consistency.
Stats writes likewise use controlled functions or trusted server logic.
Storage objects require separate ownership policies.

## Account deletion backend

Account deletion uses a trusted Supabase Edge Function with service-role
credentials. The function validates the caller JWT, derives the target account
server-side, verifies the current password, issues a short-lived single-use
proof, and only then executes final deletion. Client-supplied user IDs or
client booleans indicating reauthentication are not trusted.

The verification response contract is:

- success: HTTP 200 with `{ step: "verify-password", proof: { proof, expiresAt } }`
- incorrect password: HTTP 401
- invalid/missing session: HTTP 401

The confirmation response contract is:

- success: HTTP 200 with `{ step: "confirm-deletion", deleted: true }`
- retryable failure: HTTP 503 with replacement single-use proof
- invalid/expired/reused proof: HTTP 401

Database deletion is service-only and runs through trusted RPCs called by the
Edge Function:

- `issue_account_deletion_proof`
- `consume_account_deletion_proof`
- `perform_account_deletion_db`
- `finalize_account_deletion`
- `recover_account_deletion_finalization_for_user`

The SQL workflow accepts a verified user ID from the Edge Function (it does
not rely on `auth.uid()`), anonymizes retained profile/content attribution,
removes private account data, and persists avatar/inventory cleanup paths before
private rows are removed. Storage cleanup and Auth deletion happen after those
paths are persisted. If finalization fails after Auth deletion, trusted
server-side recovery completes finalization; the endpoint must not report
successful completion until finalization is complete.

`profiles.id` intentionally remains the same UUID as the former Auth identity
but is no longer enforced by a foreign key to `auth.users`, so retained
anonymized public contributions keep referential integrity after Auth deletion.

### UnWind-Dev validation status

Tested successfully end-to-end on Android against UnWind-Dev:

- password verification succeeds only with correct current password
- cancellation at confirmation performs no deletion
- deleted account cannot sign in again
- profile/public attribution is anonymized
- public content retention works, including retained Reviews and review images
- private Pattern deletion path works
- Inventory, History, and other private rows are deleted
- Inventory Storage images are removed
- `account_deletion_state.completed_at` is populated on completion

Not validated via destructive hosted tests in this phase:

- forced mid-flight storage-provider outages during cleanup
- forced post-Auth-delete finalization failures requiring manual recovery RPC

## Reusable private-image handling pattern

Phase 5.4 review media establishes the reusable baseline for future private
image features (for example Phase 5.5 Inventory):

- Selection/validation:
  - Use `src/lib/review-editor.ts` + `src/lib/review-image-storage.ts`.
  - Accept only JPEG/PNG/WebP and enforce the 5 MB max before upload.
- Upload path contract:
  - Store bucket-relative paths in table rows (never public URLs).
  - Canonical object path: `{user_id}/{entity_id}/{unique_filename}.{ext}`.
- React Native upload:
  - Read local asset URI with `fetch(uri)` + `arrayBuffer()`.
  - Upload binary payload via `supabase.storage.from(bucket).upload(...)`.
- Display:
  - Resolve private objects with signed URLs (`src/lib/review-image-url.ts`).
  - Keep database rows as bucket-relative paths; signed URLs are runtime-only.
- Replacement/removal lifecycle:
  - Replace: upload new object -> update row path -> delete old object.
  - Remove: set row path `NULL` -> delete prior object.
  - Delete entity: delete row/entity through repository flow, then best-effort
    object cleanup.
- Policy dependency:
  - Replacement/deletion cleanup depends on owner-scoped Storage `SELECT` + `DELETE`.
  - Review-image policies are defined by
    `supabase/migrations/20261228200500_add_review_image_storage.sql` and
    `supabase/migrations/20261229013000_add_review_image_owner_select_policy.sql`.
- Failure behavior:
  - Never silently treat cleanup failures as full success.
  - Preserve the successful primary mutation (for example saved review update),
    return explicit partial-failure messaging, and avoid destructive rollback.

## Inventory private-image lifecycle (Phase 5.5)

Inventory image persistence applies the same private-image baseline with
Inventory-specific ordering and duplication rules:

- Storage and metadata contract:
  - Bucket: private `inventory-images`.
  - Metadata table: `public.inventory_item_media`.
  - Canonical object path: `{user_id}/{inventory_item_id}/{unique_filename}.{ext}`.
  - `display_order` contract:
    - `0` = thumbnail
    - `1` = additional image 1
    - `2` = additional image 2
- Create/Edit:
  - Save the Inventory item row first.
  - Persist image-slot changes as ordered `inventory_item_media` rows.
  - Replacement uses new object path + metadata update, then old-object cleanup.
  - Removal deletes metadata row first, then performs object cleanup.
- Duplicate:
  - Source images are prefetched in the Create-duplicate form.
  - On save, a new Inventory row is created, then each retained source image is
    copied into a new duplicate-owned path under the new `inventory_item_id`.
  - Source media records/objects are never reused as canonical references for
    the duplicate and are never deleted.
- Delete:
  - Deleting an Inventory item cascades metadata row deletion.
  - Repository flow then cleans up remaining owner-scoped Storage objects.
- Display:
  - Runtime resolves private object paths to signed URLs.
  - Database rows store only bucket-relative paths.

## Supabase client foundation

The shared typed client lives in `src/lib/supabase.ts` and uses
`src/types/database.types.ts`. Its runtime dependencies are
`@supabase/supabase-js`, `@react-native-async-storage/async-storage`, and
`react-native-url-polyfill`. AsyncStorage is the React Native session adapter:
it supports the full persisted session payload, unlike SecureStore's small
platform payload limits. AsyncStorage is not encrypted at rest; do not treat it
as secure storage for arbitrary secrets.

The current hosted development backend is **UnWind-Dev**, not the separate
production project. Copy `.env.example` to the ignored `.env.local` and set
`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the
UnWind-Dev Dashboard's **Connect** dialog or **Project Settings > API Keys**.
Only the project URL and publishable client key belong in Expo. `EXPO_PUBLIC_`
values are bundled into the client; a `service_role` key, Supabase CLI token,
database password, JWT signing secret, or credential-bearing connection string
must never be put in Expo configuration or source.
`EXPO_PUBLIC_SUPABASE_PROFILE_AVATAR_BUCKET` configures the avatar Storage
bucket used for Profile Home avatar URL resolution and profile-avatar uploads.
When unset, avatar display falls back to the default icon and avatar upload or
removal from profile editing is unavailable.

The client validates those values during initialization and configures
persistent sessions, automatic token refresh, and URL-session detection off.
On native platforms it has one AppState listener to run token refresh only
while the app is active. To check the local setup, run `npx tsc --noEmit`;
configuration errors name the missing/invalid variable without printing its
value when the client module is imported. In this client-only slice the app
imports the client through AuthProvider at startup, so valid UnWind-Dev
configuration is required even when using the mock-app development bypass. A
non-mutating `GET /auth/v1/health` request with the publishable key can validate
endpoint reachability; do not query application tables as `anon` has no table
access. Credential validation requires a development Auth account created
through the normal UnWind-Dev Auth administration flow; never use production
credentials.

AuthProvider and route protection are implemented as described below.

## Supabase database types

The generated public-schema types live in `src/types/database.types.ts` and
should be committed. Do not edit this generated file manually. After database
migrations change the schema, validate the local schema and regenerate the
types:

```powershell
.\node_modules\.bin\supabase.cmd db reset --no-seed
.\node_modules\.bin\supabase.cmd test db
.\node_modules\.bin\supabase.cmd db lint --schema public
cmd /c ".\node_modules\.bin\supabase.cmd gen types typescript --schema public > src\types\database.types.ts"
npx tsc --noEmit
```

The CLI generates from the local database by default; do not generate these
types from a hosted project.

The hosted type generator may conservatively emit `public_profiles.id` as
`string | null`, while the local generator emits `string`; the underlying
`profiles.id` primary key remains non-null. Application consumers of the view
must still narrow/check `id` before use. Do not edit generated types or change
the view solely to coerce this generated nullability.

## Local Supabase seed workflow

`supabase/config.jsonc` enables the deterministic local fixtures in
`supabase/seed.sql`. Use `.\node_modules\.bin\supabase.cmd db reset` to recreate
the local database and load them. To verify the empty-database migration tests
independently, run `.\node_modules\.bin\supabase.cmd db reset --no-seed`
followed by `.\node_modules\.bin\supabase.cmd test db`; then use a normal
`.\node_modules\.bin\supabase.cmd db reset` to restore the seeded development
database. The seed uses synthetic local Auth identities without passwords or
Storage objects.

## Hosted-development content fixtures

`supabase/seed.sql` is LOCAL ONLY (it creates synthetic Auth users); never run it
against UnWind-Dev. Hosted content comes from
`supabase/dev-fixtures/hosted-dev-content.sql`, a manual DEVELOPMENT ONLY
script. It requires the creator's existing profile UUID (edit the single
`creator_text` constant), creates no Auth users, profiles, or user state, uses
deterministic `e0000000-...` IDs, and is safe to re-run. Patchwork and Sunrise
Chain are marked author-abandoned to test "Anonymous User" rendering. Preview
media stays NULL (bundled images are fallbacks).

Hosted inventory fixtures come from `supabase/dev-fixtures/hosted-dev-inventory.sql`,
also DEVELOPMENT ONLY and manually run. It inserts deterministic inventory rows
for User A and User B, is safe to re-run (`ON CONFLICT DO NOTHING`), and does
not create media rows or storage objects.

User state is created later by signing in as a real user and calling the
progress/save RPCs. The RPCs only move percent_progress to 0 (start/restart)
or 100 (complete); no RPC sets an arbitrary value such as 71%, so mock
percentages cannot be reproduced until a tracking RPC exists. Saved-only,
Not Started + Saved, and In Progress at 0% can be set up now (for example
User B: Save Patchwork; Save Macrame Ending Tutorial; Start and Save Guide to
Alpha Patterns; Start Chevron).

Run local checks with `supabase db reset --no-seed`, `supabase test db`,
and `supabase db lint --schema public`, then regenerate types.

## Authentication and route protection

`src/providers/auth-provider.tsx` is the single source of real Supabase Auth
session state. It restores the persisted session with `getSession()`,
subscribes to Auth state changes, and owns Sign In, Sign Up, verification
resend/callback, account-status lookup, profile setup, and Sign Out. Sign In
and Register trim and lowercase email; passwords are never trimmed. Both forms
validate required values and basic email syntax, and Register also requires a
matching confirmation. The UI does not impose a password-strength floor:
the UnWind-Dev Auth settings endpoint confirms signup is enabled and email
autoconfirm is disabled, but does not expose the configured password minimum or
strength rules. Supabase remains the password-policy authority and any Auth
policy rejection is shown as a safe message.

Email verification is required. Register calls `supabase.auth.signUp()` with
`Linking.createURL('auth/callback')` as `emailRedirectTo` and does not create an
application profile. Verify Email uses `supabase.auth.resend({ type: 'signup'
})` with the same redirect and a UI cooldown. The existing app scheme is
`unwind`; `detectSessionInUrl` remains disabled. The callback route reads
Supabase's implicit-flow access and refresh tokens from the incoming link and
passes them to `supabase.auth.setSession()`. AuthProvider then observes the real
session and checks account status rather than assuming a confirmation event or
screen-level route outcome.

Supabase completes email verification before redirecting to the configured
callback. The stable mobile callback for a development build is
`unwind://auth/callback`; the verification link is expected to include
`type=signup` and `redirect_to=unwind://auth/callback`. Allow this callback in
the UnWind-Dev Supabase Auth URL Configuration.

Expo Go does not reliably handle UnWind's custom scheme. For Expo Go testing,
use the supported fallback: register, open the verification link, return to
UnWind, sign in, then continue to New User Setup. Do not disable email
verification to work around Expo Go. A future Expo development build must
validate the complete callback flow: open the verification link, UnWind opens,
the `/auth/callback` route handles the session, and the user reaches New User
Setup.

Forgot Password calls `supabase.auth.resetPasswordForEmail()` with the same
callback URL and always uses neutral success wording. Supabase completes the
recovery-link action before redirecting. The callback recognizes the SDK's
`PASSWORD_RECOVERY` event (and the current callback's `type=recovery` marker)
separately from signup verification, then routes to `/new-password` without
using profile completeness to choose the next screen. New Password calls
`supabase.auth.updateUser({ password })`; after success, the local recovery
session is ended and the user returns to Sign In. During Expo Go testing,
opening a recovery link may require returning to UnWind manually if the
account action succeeds but Expo Go does not reopen. Installed development-
build callback validation for recovery remains deferred.

Auth callback lifecycle is intentionally single-use per delivered link.
Route guards allow a signed-in user to enter `/auth/callback` when a fresh
callback link is pending, so authenticated Change Password recovery can use the
same callback path as signed-out Forgot Password. Callback-link eligibility is
derived from callback intent (`signup`, `recovery`, `email_change`) plus a
stable digest of callback credentials (`token_hash` or access/refresh token
pair). Once a callback attempt resolves, that callback signature is marked
consumed so stale links cannot hijack later normal navigation after logout or
subsequent sign-in. New callback links remain eligible because they produce a
different signature.

Settings -> Account -> Security opens the Change Password screen, which also
uses `supabase.auth.updateUser({ password })`. A successful authenticated
password change preserves the current Supabase session. Password requirements
remain enforced by Supabase Auth; the client requires only a password and a
matching confirmation. Reauthentication-required responses are surfaced
without a client-side workaround.

Daily streak tracking uses the authenticated RPC
`public.record_daily_activity(user_timezone text)`, which derives the caller
from `auth.uid()`, validates the supplied IANA timezone, uses server time as
the authority, and updates `user_stats` atomically. The app attempts this after
account status reaches ready and when returning to foreground; failures are
non-blocking for navigation/authentication.

Custom Gmail SMTP is configured only in hosted UnWind-Dev. Its App Password
must never appear in source code, environment files, documentation, or chat.
No hosted Auth redirect or SMTP configuration is changed by this
implementation.

Whenever a real session is established or restored, AuthProvider validates it
with `supabase.auth.getUser()` before trusting its email status or checking
`profiles.id`. A server-confirmed unverified user routes to Verify Email; a
verified user with no profile routes to New User Setup, and an existing profile
routes to Landing. Explicit missing, invalid, expired, or unauthorized Auth
responses clear only the current local session with
`supabase.auth.signOut({ scope: 'local' })`; centralized routing then returns
the user to Welcome. Retryable network failures retain the session and expose
a safe retry state. Profile-setup authorization failures are revalidated before
they can route to Verify Email. Verify Email and New User Setup provide a
Return to Sign In action that clears the local session and pending resend
cooldown first. The root native Splash waits for fonts, session restoration,
and initial account resolution so Landing cannot flash before account status
is known. This is the only profile read in this phase; normal profile and
application data loading remain deferred.

New User Setup trims only outer username whitespace and validates 3-30 ASCII
letters, digits, underscores, or hyphens without changing case or deleting
invalid characters. Database uniqueness remains authoritative; the UI maps a
duplicate RPC result to a safe “That username is already taken” message and
does not pre-check availability.
`public.complete_profile_setup(username text)` accepts no user ID, derives the
caller from `auth.uid()`, requires a verified Auth email, and atomically
inserts `profiles.id = auth.uid()` plus the default `user_stats` row. It is a
narrow `SECURITY DEFINER` RPC with a fixed search path; EXECUTE is granted only
to `authenticated`, not `PUBLIC`, `anon`, or `service_role`. Ordinary clients
still cannot directly insert profiles or insert/update Stats. No
`service_role` key is used in Expo.

Settings -> Account -> Log Out calls `supabase.auth.signOut()` through the
provider after confirmation. A successful Auth event clears the real session
and Supabase removes its persisted session; route protection returns the user
to Welcome. Errors leave provider session state untouched and are surfaced as
safe retryable UI messages. Supabase manages session persistence through the
configured storage adapter; credentials are never persisted by the app. Safe
diagnostic fields do not include credentials or tokens.

The root `Stack.Protected` guards the `(app)` group and the separately
presented Pattern, Tutorial, Inventory, creator, and workspace routes until a
verified account has a profile. `/verify-email`, `/new-user-setup`, and
`/auth/callback` are transitional routes with state-specific guards. The root
index routes signed-out users to Welcome, unverified sessions to Verify Email,
profile-less verified users to New User Setup, and complete users to Landing.
On session-restoration failure, expose a safe error and continue as
unauthenticated rather than holding Splash indefinitely. A retryable failure
during server-side session validation instead keeps the local session and
blocks account routing until retry succeeds. Do not add a timeout or a separate
React splash screen.

Keep exactly one Sign In development shortcut, gated by `__DEV__`. It sets the
provider's in-memory `isDevelopmentBypass` solely to allow mock app routes. It
does not create or persist a Supabase `Session` or `User`, and it never
authorizes application data. Application data access must require a real
authenticated Supabase session. The bypass clears on app restart and will be
removed in a later authentication milestone. If Settings is opened using only
the DEV bypass, its Log Out action clears that in-memory flag without calling
Supabase Auth. It skips profile-completeness routing but never represents a
Supabase Session, authorizes data access, or calls the profile-setup RPC. With a
real Session, Log Out uses the provider's real `signOut()` action instead.

Welcome, Register, Verify Email, Forgot Password, New Password, and New User
Setup are wired to the real Auth/account-setup flow. Real email/password Sign
In, Sign Out, password recovery, and authenticated password change are
implemented. Profile editing and application data loading remain deferred.
Auth screens must not own or simulate session state. The DEV bypass is temporary and remains
separate from real authentication and database authorization.

Expo Go and development builds do not fully reproduce the native splash screen;
verify its presentation on a release build as well.

## Phase 5.7 integration stabilization snapshot (2026-12-29)

Automated validation executed locally:

- `npx vitest run`: 39 files, 161 tests passed
- `npx supabase test db`: 22 files, 639 tests passed
- `npx tsc --noEmit`: passed
- `npx expo lint`: passed with existing warnings only (no errors)
- `npx supabase db lint --schema public`: no schema errors

Integration/regression review focus covered:

- Auth/session restore and route guards
- Profile/Settings/Security flows
- Email change and password recovery/update flows
- Reviews + review-image visibility rules
- Inventory CRUD + inventory-image storage cleanup
- Saved/Progress/History transactional RPC behavior
- Account deletion proof flow, anonymization, and recovery path
- Navigation redirects for authenticated/transitional/signed-out states

Confirmed fixes in this milestone:

- Account-deletion password verification now parses the deployed Edge Function
  contract (`{ step: "verify-password", proof: { proof, expiresAt } }`) and
  no longer classifies valid HTTP 200 responses as unexpected failures.

Known limitations after stabilization:

- Expo Router web SSR stack-overflow issue for some Projects routes remains a
  development-web concern (native mobile unaffected in current testing).
- `expo lint` still reports non-blocking warnings in unrelated files; no lint
  errors were produced.
- Destructive hosted failure injection (for example forcing storage outages
  mid-deletion) remains untested in UnWind-Dev.

Phase 6 readiness:

- Recommended to proceed with Phase 6 (Pattern/Tutorial creation).
- No blocking integration or RLS regressions were identified in Phase 5.1–5.6
  during this stabilization pass.

## Known development issue: Expo Router Web SSR

During development with Expo SDK 58, Expo Router web server-side rendering
can produce an order-dependent stack overflow when directly loading nested
Projects routes such as:

- `/projects`
- `/projects/saved`

The error occurs inside Expo's web server-rendering path
(`escapeTextForBrowser`). Current investigation found no recursive component,
duplicate route, circular theme value, or malformed Projects route
registration in application code. Native mobile navigation through Expo Go is
currently unaffected.

Re-evaluate this issue if Expo/Expo Router is upgraded, web becomes a supported
UnWind platform, or the same behavior appears on iOS or Android.

Projects Saved and progress are represented independently in the in-memory
mock model. This does not add real Saved, progress, or History persistence;
`DATABASE_SCHEMA.md` remains authoritative for database terminology and
intended persistence behavior.

## Known development issue: ESLint

ESLint is not currently configured. expo lint attempts dependency installation. Lint setup is deferred and should not be treated as a passing validation step until explicitly configured.
