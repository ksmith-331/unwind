# UnWind Navigation

This document is authoritative for route hierarchy and navigation behavior.

## Public flow

- The native splash is shown while the application loads. In the current
  session-routing milestone, it remains visible until fonts and the persisted
  Supabase Auth session are resolved. `/` routes a real session to `/landing`
  and a signed-out user to `/welcome`.
- Welcome navigates to `/sign-in` or `/register`. Sign In navigates to
  `/forgot-password`; Register offers a link back to Sign In. Back from
  Sign In or Register returns to Welcome, and Forgot Password returns to
  Sign In. Android Back follows the same public route stack.
- Sign In calls Supabase Auth through AuthProvider; its Auth state transition
  resolves to Landing without a screen-level redirect. Register remains
  unconnected. Verify Email and New User Setup remain placeholders. These two
  transitional routes remain available regardless of session state; no
  verification or onboarding state is inferred.
- Normal public auth routes are protected from authenticated users, who resolve
  to Landing. Authenticated application routes are protected from signed-out
  users, whose direct route attempts resolve through `/` to Welcome.
- A development-only shortcut on Sign In enters the mock app through an
  in-memory route bypass. It creates no Supabase session or user, is not
  persisted, and does not authorize database access.
- The root app shell keeps one woven texture mounted beneath public auth,
  Landing, and authenticated routes; intentionally plain screens cover it
  with their own light surface.

## Authenticated entry and main tabs

Landing is the authenticated entry screen and is **not** a selectable main
tab. Its bottom navigation is visible with no active tab. After entering the
main application, Landing is not normally reachable through tab navigation.

The selectable main tabs appear in this order:

1. **Projects** — root: In Progress
2. **Discover** — root: Create
3. **Profile** — root: Profile Home

### Remembered state and reselect

Switching to a different main tab preserves that destination tab's previously
visited nested/subtab state. For example, returning to Projects after visiting
Discover restores Projects / Saved if that was the last Projects subtab.

Pressing the already-active main tab returns to that tab's root:

- Projects -> In Progress
- Discover -> Create
- Profile -> Profile Home

## Subtab groups

- **Projects:** In Progress, Saved
- **Discover:** Create, Learn
- **Profile Library:** Inventory, Patterns, Tutorials
- **Profile Stats + History:** Stats, History

Subtabs are sibling views within their persistent main-section shell.
SubTabs support both label taps and horizontal swipes: swipe left advances to
the next tab, swipe right returns to the previous tab, and neither end wraps.
Vertical scrolling and ordinary control taps remain unaffected.

Projects In Progress and Saved each support local title search; changing the
query filters the current list and does not change routing. Opening and
dismissing a detail overlay preserves the originating query.

Discover section controls navigate independently of their individual
pressable previews:

- My Patterns -> `/profile/library/patterns`
- My Tutorials -> `/profile/library/tutorials`
- Continue -> `/projects` (In Progress)

Continue currently includes Guide to Alpha Patterns (`community-guide-alpha-patterns`),
an in-progress Tutorial at 71%. A future Continue destination may filter
In Progress to Tutorials; the current destination does not apply that filter.

## Profile destinations

Profile Home links to the Profile Library, Stats + History, and Settings.
Account management is part of Settings; there is no separate My Account
destination.

Settings retains the conceptual `/profile/settings` destination but is
presented by the app-level stack above the main Tabs navigator. The
MainNavigationBar is hidden while Settings is visible, and the underlying
Tabs navigator remains mounted to preserve tab state. Settings' back control
returns explicitly to `/profile` (Profile Home), not to a nested Profile
destination.

Settings -> Account -> Log Out uses a native confirmation alert. After a real
Supabase Sign Out succeeds, the AuthProvider session change disables
authenticated routes; the root index resolves to Welcome. When only the
`__DEV__` bypass is active, Log Out clears that in-memory bypass without
calling Supabase Sign Out.

## Detail and workspace exceptions

Ordinary nested screens remain within their main tab and retain the main
navigation bar. These presentations are exceptions:

- `/pattern/[patternId]`, `/tutorial/[tutorialId]`, and
  `/inventory/[inventoryItemId]` are canonical modal detail routes presented
  above the current app route.
- The exact originating screen and its state remain mounted beneath a
  full-window scrim. The navbar, SubTabs, FAB, and origin content are covered,
  not removed; they are non-interactive while the modal is open.
- Dismissing a detail returns to the exact origin without resetting its tab,
  subtab, search, or other retained state.
- Description, Reviews, Notes, and Restock are local pages within the detail
  overlay. Back from an internal page returns to the main detail; Back from
  the main detail dismisses the overlay. Outside-tap dismissal closes the
  entire overlay.
- Pattern tracking/editing and tutorial tracking/viewing/editing workspaces
  occupy the full screen and hide the main navigation bar.
- Unauthenticated screens do not show the authenticated main navigation.

Pattern and Tutorial detail routes are reusable across their originating
screens; source location and current ownership/progress affect the available
actions, not the identity of the route.

The root route guard protects `(app)` and the direct modal, creator, and
workspace routes as authenticated surfaces. Their placement outside `(app)` is
for navigation presentation, not public access.
