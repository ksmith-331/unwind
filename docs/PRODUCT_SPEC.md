# UnWind Product Specification

This document is authoritative for product behavior and feature requirements.
Implementation and platform constraints belong in `ENGINEERING.md`;
navigation structure belongs in `NAVIGATION.md`. Database terminology and
persistence semantics belong in `DATABASE_SCHEMA.md`.

## Purpose

UnWind helps crafters discover, organize, track, and complete patterns and
tutorials; manage craft materials; view their progress; and share work with a
crafting community.

## Authentication and Landing

- The application always displays the native splash screen while loading.
- Startup keeps the native Splash visible until fonts and the persisted
  Supabase Auth session are resolved. A verified real session triggers a
  focused lookup of the caller's own profile before routing: a complete account
  proceeds to Landing, an account without a profile proceeds to New User Setup,
  and an unverified session proceeds to Verify Email. A signed-out user
  proceeds to Welcome. This profile check does not load normal application
  data.
- Welcome links to Sign In and Register. Sign In validates the entered email
  and password locally, then authenticates through Supabase Auth in UnWind-Dev.
  AuthProvider observes the resulting real session and routes according to
  email-verification and profile-completeness state. Register validates email,
  required password/confirmation, and matching passwords, then creates the
  Auth identity through Supabase Auth. Email verification is required; Register
  routes to Verify Email and does not create the application profile.
- A verified authenticated user without a profile completes New User Setup by
  choosing a unique username (3-30 ASCII letters, digits, underscores, or
  hyphens; outer whitespace is trimmed and case is preserved). The
  `complete_profile_setup` RPC creates `profiles` and default `user_stats`
  atomically for `auth.uid()`. It does not accept a client-supplied user ID.
- A single `__DEV__`-only shortcut on Sign In may enter the mock app through an
  in-memory route bypass. It creates no Supabase user, Session, or User, is not
  persisted, skips profile-completeness routing, and does not authorize
  application data.
- Forgot Password sends a neutral password-recovery request. Recovery callbacks
  route to New Password and return to Sign In after the recovery session is
  ended. Verify Email is available to signed-out and unverified users; New User
  Setup is available only to verified authenticated users whose profile is
  missing.
- Settings -> Account -> Log Out asks for confirmation, then signs out through
  Supabase Auth. AuthProvider observes the cleared session and route protection
  returns the user to Welcome. When only the DEV bypass is active, Log Out
  clears that in-memory bypass without calling Supabase Auth. Security supports
  authenticated password changes. Profile editing and application-data loading
  remain deferred.
- Backend access requires an authenticated UnWind account. The `anon` role
  receives no application-table access. “Community” content is readable by
  authenticated users who do not own it, subject to publication and archival
  rules; it is not anonymous browsing.
- Landing is outside the selectable main-tab group. It displays the shared
  bottom navigation with no active tab and is not normally revisited after
  entering the main application.
- “Pick up where you left off” is intended to resume the user's most recent
  active project or tutorial.

## Projects

Projects contains the user's patterns and tutorials in two independent views:

- **In Progress** contains both in-progress Patterns and Tutorials and
  displays their progress.
- **Saved** contains content the user saved for reference, regardless of its
  progress state. Saved content may be Not Started, In Progress, or Completed,
  and may appear in both Projects views. Saved is not a progress status.
- Progress is `NOT_STARTED`, `IN_PROGRESS`, or `COMPLETED`. Saving or removing
  from Saved does not change progress. Starting, restarting, completing, or
  removing from In Progress does not change Saved.
- Both views support case-insensitive local search by title. Clearing the
  query restores the full list; no matches show `No projects found.` Search
  does not alter routing.
- Guide to Alpha Patterns (`community-guide-alpha-patterns`) currently
  represents a Saved, in-progress Tutorial at 71% and appears in Projects In
  Progress and Projects Saved.

Detail actions combine independent Saved, progress, and ownership/content
eligibility state. Saved content offers **Remove from Saved** with a filled
bookmark; unsaved content offers **Save** with an unfilled bookmark.

Progress actions are **Start** when Not Started; **Continue**, **Restart**, and
**Complete** when In Progress; and **Restart** when Completed. Restarting
In Progress offers three choices: restart from 0% and remain In Progress,
remove from In Progress and return to Not Started, or cancel. Restarting
Completed content moves it back to In Progress.
The UI does not offer Restart when content is Not Started; Start is the
separate transition for that state, and the database Restart operation rejects
Not Started content.

Owned Patterns and Tutorials offer **Edit** and **Delete** when not In
Progress. An eligible, non-owned Pattern offers **Remix**, not Edit. A
non-owned Tutorial offers neither Edit nor Remix. Ownership-management actions
are omitted from the detail action bar while content is In Progress; they
belong in the tracking environment's options. There is no separate
Remove-from-In-Progress action-bar icon.

**Delete** is a non-mutating placeholder in the current mock. Published or
community content should not normally be physically deleted through the
ordinary user workflow; prefer author abandonment or trusted moderation
archival. A never-published Draft with no external references may eventually
be eligible for deletion, but that exception is deferred. **Save** and
**Remove from Saved** update the current in-memory mock state only; they are
not persisted.

Remixing is available only for a public, published, non-archived Pattern not
owned by the current user. A Remix is a new Pattern and does not edit or copy
the original in this mock checkpoint. Pattern details may show
`Remixed From: [pattern name] by [pattern author]` and link to that direct
source; ancestry-chain traversal is not part of this checkpoint. Tutorials do
not support Remix.
Start and Continue navigate to the existing mock tracking/view workspaces.
Restart and Complete update only in-memory mock progress; they do not write
History or persist state.

New user-created Patterns and Tutorials begin Draft and Private. Before first
publication, the creator may edit normally. Publishing changes content to
Published and Public. For the ordinary creator workflow, this is one-way:
creators cannot return Published content to Draft or change publicly published
content to Private. After publication, creators may maintain or abandon their
content; trusted moderation may archive it when necessary. These controls are
not yet implemented and must use a controlled backend operation rather than an
arbitrary client update.

Abandonment is distinct from archival. Abandonment retains the content and its
relationships, removes the creator's editing rights, and displays generic
“Anonymous User” attribution without the former username/avatar. Otherwise
eligible content may remain community-readable. Archival is a rare trusted
moderation/platform action: it retains content and related state, History,
Reviews, and Remixes but removes the content from ordinary user-facing flows.
Abandonment anonymizes attribution for that Pattern or Tutorial only; it does
not globally anonymize the creator's profile or other active content.
Archived content cannot receive new Saves, Starts, Reviews, or Remixes.
Existing references are not hard-deleted.

## Content detail overlays

Pattern, Tutorial, and Inventory details use canonical content routes presented
as modal overlays above the exact originating screen. The origin remains
mounted with its tab, subtab, content, search, scroll position where practical,
navbar, and FAB state. A full-window black scrim at 40% opacity covers the
origin and blocks its interaction and accessibility traversal while the detail
is open. The detail card rises from the bottom; tapping outside it or using
Back on the main detail closes the overlay and restores the existing origin.

Description, Reviews, and Inventory Notes/Restock are internal pages of the
detail overlay, not separate global destinations. Back from an internal page
returns to the main detail; Back from the main detail closes the overlay.
Outside-tap dismissal closes the entire overlay from any internal page.

Main Pattern/Tutorial detail normally keeps a fixed header and action bar
around a bounded, non-scrolling body. Titles and Description/Reviews previews
are bounded and truncated. Full descriptions and reviews appear on internal
pages, which may scroll. Reviews require a username, rating, and date; written
text and an image are optional. The full Reviews view supports rating-only
reviews without placeholder text.

Only authenticated users access community content or Reviews. Reviews are
visible only while their associated content is Published, Public, and
non-archived; archived-content Reviews remain stored but are hidden even from
their author. Authenticated users may create Reviews as themselves for eligible
content, may create multiple Reviews for the same content, and may edit only
their own rating and review text or delete their own Review. Identity, content
references, and timestamps are not ordinary user-editable fields.
Optional Review image editing remains planned, with persistence deferred.
Trusted moderators may eventually delete any Review through administration;
there is no client-side moderator role.

Detail actions derive from Saved state, progress state, and ownership/content
eligibility rather than only from the originating screen. Owned Patterns and
Tutorials offer Edit and Delete outside In Progress; eligible non-owned
Patterns offer Remix; non-owned Tutorials offer neither Edit nor Remix.
Ownership actions are available from the tracking environment rather than the
detail action bar while content is In Progress.

Inventory detail presents paired item photos and structured Brand, Color,
Type, Size, SKU, and Stocked At/vendor information, followed by bounded Notes
and Restock previews. Vendor labels are informational. Notes and Restock open
local pages within the same overlay. Inventory detail offers Duplicate, Edit,
and Delete; these actions remain non-mutating placeholders until supported
creation, editing, and persistence flows exist. Deleting an Inventory item
must not be confused with removing a Pattern or Tutorial from Saved or
changing its progress.

Inventory Items, their Vendor associations, and media metadata are private to
their owner. Authenticated users may read the shared Vendor catalog, but
ordinary users cannot create, rename, or delete Vendor rows; trusted
administrators maintain that catalog manually for now. Users may eventually
request new Vendors. A generic Other Vendor may be available when needed; no
Other record is seeded by this specification.

## Discover

### Create

- Shows community patterns and a separate **My Patterns** subsection for
  Patterns created by the current user. My Patterns links to Profile Patterns.
- With an empty search query, shows My Patterns, a neutral **Patterns**
  heading, and the combined community and personal pattern results.
- During active search, hides My Patterns and the Patterns heading and shows
  only matching combined pattern results or the **No patterns found** empty
  state.
- Clearing the search with the SearchInput X restores the normal browse
  sections and complete combined result list.
- A future filter may exclude personal patterns.
- Patterns can be viewed, started or continued in tracking, edited when
  user-owned, remixed when eligible and not owned, and added to or removed from
  Saved.

### Learn

- Shows community tutorials, **Continue**, and **My Tutorials** subsections.
- **Continue** means Tutorials currently in progress for the current user.
  Guide to Alpha Patterns (`community-guide-alpha-patterns`) is currently
  included at 71%. Continue links to Projects In Progress; a future version
  may filter that destination to Tutorials, but the current destination does
  not apply a filter.
- **My Tutorials** means Tutorials created by the current user; it is not an
  in-progress list.
- My Tutorials links to Profile Tutorials.
- With an empty search query, shows Continue, My Tutorials, a neutral
  **Tutorials** heading, and the combined community and personal tutorial
  results. Continue tutorials are not included in the search result dataset.
- During active search, hides Continue, My Tutorials, and the Tutorials
  heading and shows only matching combined tutorial results or the
  **No tutorials found** empty state.
- Clearing the search with the SearchInput X restores the normal browse
  sections and complete combined result list.
- A future filter may exclude personal tutorials.
- Tutorials can be viewed, started or continued, and added to or removed from
  Saved. User-owned tutorials can be edited; Tutorials do not support Remix.

Authenticated users may read all Project Types and Project Subtypes. Ordinary
users cannot create, edit, or delete these reference catalogs; trusted
administrators maintain them manually for now. Users may eventually request
new entries. Subtypes may eventually offer Other where appropriate, but Project
Types do not use a generic Other type.

## Profile

Profile Home includes the user's profile photo/avatar, username, email,
Inventory, Patterns, Tutorials, Stats + History, and Settings. There is no
separate My Account destination; account management belongs under Settings.
Profile Home, Inventory, Patterns, Tutorials, Stats, and History use the woven
textile background; Settings remains intentionally plain and light.

Email is account-owner information supplied by Supabase Auth, not a public
profile field. Other authenticated users may see only public identity and
attribution information (username and approved avatar/profile image) plus
content that is itself publicly eligible. They must not receive the user's
email, Saved/In Progress content, Inventory, History, Stats, or account/security
data through the public profile surface. Profile owners may edit only approved
user-facing profile fields; authentication/security changes belong to
Supabase Auth.

The Profile Library contains exactly **Inventory**, **Patterns**, and
**Tutorials**. Tutorials are an intentional production addition even though
the original Figma Profile Library omitted that tab.

- Inventory contains user-created organizational records for materials.
- Patterns and Tutorials contain content created by the current user.
- Inventory, Stats, and History are private to the authenticated owner. Stats
  displays dynamic statistics; derived totals come from source records, while
  streak writes use controlled backend logic rather than direct client updates.
- History is an occurrence log of patterns and tutorials the user has worked
  on. Users can read only their own History; writes must preserve current
  progress and History atomically through backend functions.
- Settings is one grouped surface with **Account** (Profile, Security, Log
  Out), **Notifications** (Project & tutorial reminders, Community activity,
  App updates), **Appearance & Accessibility** (system Reduce Motion and a
  Theme/System placeholder), **Privacy & Data** (Privacy settings, Cookie use,
  Delete account), and **About** (About UnWind, Terms of Service, Privacy
  Policy, Open-source licenses, and app version).
- Notification controls currently demonstrate local-only UI state. Log Out is
  the implemented Account action and ends the Supabase session; Profile,
  Security, theme selection, privacy/data actions, and legal/about destinations
  remain future functionality and do not mutate accounts, persist preferences,
  or navigate to placeholder destinations.
- Delete account is a non-functional destructive-action placeholder and must
  eventually require confirmation before any deletion capability exists.

## Stats

Stats displays dynamic user data for:

- Daily Streak
- Longest Streak
- Projects Completed
- Projects Created
- Reviews Created
- Tutorials Created
- Tutorials Completed
- Project Types Made
- Materials Logged

The visible presentation of a statistic may vary; the list above defines
tracked statistics, not a requirement that every statistic appear on every
Stats screen design.

## History

History records occurrences of working on a pattern or tutorial. Each
HistoryItem represents one occurrence; multiple HistoryItems may refer to the
same underlying content. Completion is historical state of that occurrence:
restarting content may change its current state but does not erase or change a
previous completed HistoryItem. History supports searching by content; dates
and other future behavior are defined in the data model and design as
applicable.

The intended occurrence behavior is defined by `DATABASE_SCHEMA.md`: restarting
an In Progress item from 0% abandons its current occurrence and creates a new
In Progress occurrence; removing it from In Progress abandons the current
occurrence and returns current progress to Not Started without changing Saved;
restarting Completed content creates another History occurrence. History
mutation is not implemented in the current mock. Once persistence is connected,
clients must not directly write `user_patterns`, `user_tutorials`, or
`history_items`; the later transactional functions must preserve current
progress and History consistently. Archived content cannot receive new Saves,
Starts, Reviews, or Remixes, while retained History remains available to
aggregate Stats but hidden from ordinary History views.

## Search

Text search is case-insensitive. Projects In Progress and Saved, Discover
Create and Learn, Profile library lists, and History use local title filtering
where implemented. The filter button remains a future capability; there is no
production microphone or voice-search feature.

## Media identity

Detail, list, compact subsection, project, Discover, Profile, and History
appearances for one stable content ID use the same underlying source media.
Different image containers may display different centered cover crops.

## Floating action button

Some main-list views are intended to provide a floating action button (FAB)
that opens an action tray for relevant create, upload, or search actions.
Planned actions are not necessarily implemented or functional. Where present,
the FAB toggles its tray; tapping outside dismisses it without activating
content beneath; navigating away or changing its relevant subview closes it.
The tray's shell persists between sibling views where the product calls for
it. Stats and History do not have creation actions and do not use a FAB.
