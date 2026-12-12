# UnWind Copilot Context

## Documentation authority

- `PRODUCT_SPEC.md` -> product behavior and feature requirements
- `NAVIGATION.md` -> route hierarchy and navigation behavior
- `DESIGN_SYSTEM.md` -> production visual/design requirements
- `DATA_MODEL.md` -> conceptual data structures
- `ENGINEERING.md` -> implementation, platform, development, and tooling
  constraints
- `DATABASE_SCHEMA.md` -> database terminology and persistence semantics
- `app-architecture.md` -> Figma frame/node inventory and visual reference

When documents conflict, follow the authoritative document for that category.
`app-architecture.md` does not override product behavior. Figma visual intent
does not override finalized production requirements.
`App Documents v4.3.docx` is the current product/UI source artifact; the
synchronized Markdown documents are the implementation reference, with
`DATABASE_SCHEMA.md` authoritative for database terminology and persistence.

## Backend security guardrails

- UnWind requires authentication for application data. `anon` receives no
  application-table access; community content is readable only by authenticated
  non-owners when eligible under `DATABASE_SCHEMA.md`.
- Public profile data is limited to username and approved avatar/profile image,
  plus independently eligible authored content. Never expose email, private
  user relationships, or account/security data through a public profile.
- New Patterns/Tutorials begin Draft/Private. Publication is one-way to
  Published/Public for ordinary creators. Abandonment anonymizes attribution
  while retaining references; archival is trusted moderation, retained-but-
  hidden content.
- Project Types, Subtypes, and Vendors are authenticated-readable reference
  catalogs maintained by trusted administrators, not ordinary users.
- `user_patterns`, `user_tutorials`, and `history_items` are owner-readable but
  must not receive direct client write access. Their mutations use later
  transactional functions. Stats are owner-readable and function/trusted-
  server-write only.
- Reviews are visible only with eligible associated content. Authors create
  as themselves, edit rating/text only, and delete their own; moderator
  deletion is trusted administration.
- Inventory data and related media metadata are owner-only. Storage needs
  separate ownership policies.
- RLS does not restrict individual columns. Use restricted column grants or
  controlled functions for lifecycle, identity, and moderation-only fields.
- Do not invent a client moderator role or trust client-supplied privilege
  flags. Consult `DATABASE_SCHEMA.md` before implementing any RLS policy.

## Current application context

- React Native, Expo, Expo Router, TypeScript; production typography is
  Manrope.
- Authenticated Landing is outside the selectable main tabs.
- Main navigation: Projects, Discover, Profile.
- Main-tab state is remembered when switching tabs; reselecting the active tab
  returns to its root.
- Settings is an app-level/full-screen presentation entered from Profile; it
  hides the main navigation and returns directly to Profile Home.
- Subtab groups: Projects (In Progress / Saved), Discover (Create / Learn),
  Profile Library (Inventory / Patterns / Tutorials), Stats + History
  (Stats / History).
- Shared UI concepts include `MainNavigationBar`, persistent `SubTabs`
  shells, `SearchInput` (no microphone), `FloatingActionTray`, and the
  dynamic shared `StreakCard`.
- Wide preview-card accent colors are positional presentation state and are
  recalculated from the visible list after search/filtering.
- Discover active search hides browse-only subsections and headings; see
  `PRODUCT_SPEC.md`.
- History records occurrences separately from current content state;
  historical completion is distinct from current completion.
- Saved is independent of progress. In Progress items offer Continue, Restart,
  and Complete; Restart offers restart from 0%, remove from In Progress, or
  cancel. There is no separate Remove-from-In-Progress action-bar icon.
- Pattern Edit/Delete depends on ownership; eligible non-owned Patterns offer
  Remix, while Tutorials do not support Remix. In Progress ownership actions
  are in tracking options, not the crowded detail action bar.
- Pattern remix metadata may identify one direct `remixedFromPatternId`;
  there is no ancestry-chain traversal or real Remix copying in the mock.
- Use typed mock data that preserves conceptual relationships. Application-
  data integration and live persistence remain deferred; Auth actions,
  session validation, and profile-completeness routing are implemented. See
  `ENGINEERING.md` for current verification and deep-link testing behavior.
- Pattern, Tutorial, and Inventory details use transparent modal overlays over
  the exact originating screen; see `PRODUCT_SPEC.md`, `NAVIGATION.md`, and
  `DESIGN_SYSTEM.md`.
- `src/providers/auth-provider.tsx` restores and observes Supabase Auth session
  state, performs a focused caller-profile existence check for verified
  sessions, and owns Sign In, Sign Up, verification resend/callback, profile
  setup, and Sign Out. The root Splash waits for fonts, session restoration,
  and the initial profile-completeness check. Root route protection covers
  `(app)` plus direct detail, creator, and workspace routes; Verify Email,
  New User Setup, and `/auth/callback` are state-limited transitional routes.
- Sign In retains one `__DEV__`-only in-memory route bypass. It is separate
  from the real Supabase Session/User and never authorizes application data.
  Real email/password Sign In and required-verification Registration use
  AuthProvider and Supabase Auth. A verified profile-less user completes
  `complete_profile_setup(username)` through the provider; the database creates
  `profiles` and default `user_stats` atomically for `auth.uid()`. Settings ->
  Account -> Log Out uses AuthProvider to end the real session. Password
  recovery uses the Auth callback and a dedicated New Password route; Security
  supports authenticated password changes. DEV bypass remains in-memory, skips
  profile checks, and cannot call the setup RPC or authorize database access.
  Profile editing and normal application-data loading remain deferred.

Expo Router routes live under `src/app`. Do not create a second root app
directory. Consult the authority documents above before implementation.
