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
- Registration, password recovery, email verification, profile setup,
  and application data loading

Do not infer that a planned product action is functional before its
implementation milestone.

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

## Authentication and route protection

`src/providers/auth-provider.tsx` is the single source of Supabase Auth session
state. It restores the persisted session with `getSession()`, subscribes to
Auth state changes, and exposes the real `Session`/`User`, initialization
status, safe initialization errors, and a real `signIn(email, password)`
and a real `signOut()` operation. The Sign In screen trims and lowercases
email, validates required fields and a basic email format, then calls the
provider. The provider calls `supabase.auth.signInWithPassword`; Auth state
changes—not a screen-created session or manual redirect—drive the transition
to Landing. Settings -> Account -> Log Out calls `supabase.auth.signOut()`
through the provider after confirmation. A successful Auth event clears the
real session and Supabase removes its persisted session; route protection
returns the user to Welcome. Errors leave provider session state untouched and
are surfaced as safe retryable UI messages. Supabase manages session
persistence through the configured storage adapter; credentials are never
persisted by the app. Safe diagnostic fields do not include credentials or
tokens. The provider does not query or create an application profile; an Auth
identity is not proof that profile setup is complete.

The root `Stack.Protected` guards the `(app)` group and the separately
presented Pattern, Tutorial, Inventory, creator, and workspace routes. The root
index sends a real session to Landing and a signed-out user to Welcome.
`/verify-email` and `/new-user-setup` remain temporarily available regardless
of session state; no verification or onboarding state is inferred. The native
Splash remains visible until both fonts and initial session restoration resolve.
On restoration failure, expose a safe error to the provider and continue as
unauthenticated rather than holding Splash indefinitely. Do not add a timeout
or a separate React splash screen.

Keep exactly one Sign In development shortcut, gated by `__DEV__`. It sets the
provider's in-memory `isDevelopmentBypass` solely to allow mock app routes. It
does not create or persist a Supabase `Session` or `User`, and it never
authorizes application data. Application data access must require a real
authenticated Supabase session. The bypass clears on app restart and will be
removed in a later authentication milestone. If Settings is opened using only
the DEV bypass, its Log Out action clears that in-memory flag without calling
Supabase Auth. With a real Session, Log Out uses the provider's real
`signOut()` action instead.

Welcome, Register, Forgot Password, Verify Email, and New User Setup remain
placeholders or UI-only flows. Real email/password Sign In is implemented;
Sign Out is implemented; registration, password recovery,
email-verification behavior, profile creation, and application data loading
remain deferred. Auth screens must not own or simulate session state. The DEV
bypass is temporary and must remain separate from real authentication and
database authorization.

Expo Go and development builds do not fully reproduce the native splash screen;
verify its presentation on a release build as well.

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
