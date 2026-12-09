# UnWind Conceptual Data Model

This document describes conceptual application data, not a database schema or
implementation contract. `DATABASE_SCHEMA.md` is authoritative for database
terminology and persistence semantics. IDs are identifiers; relationships are
described in words to avoid prescribing a storage technology.

## Content

- **Pattern:** `patternID`, project type, optional project subtype,
  `patternName`, `patternDescription`, `createdBy`, `createdOn`, publication
  status (`DRAFT` or `PUBLISHED`), visibility (`PUBLIC` or `PRIVATE`),
  optional direct remix source (`remixedFromPatternId`), associated reviews,
  and pattern details.
- **Tutorial:** `tutorialID`, project type, optional project subtype,
  `tutorialName`, `tutorialDescription`, `createdBy`, `createdOn`, associated
  reviews, publication status (`DRAFT` or `PUBLISHED`), visibility (`PUBLIC`
  or `PRIVATE`), and tutorial details.
- Publication status describes lifecycle/readiness; visibility describes who
  can access the content. They are separate concepts and may be combined, for
  example a draft/Private item or a published/Public or published/Private
  item. Publication and visibility do not describe a user's current or
  historical completion. New user-created Patterns and Tutorials begin Draft
  and Private. First publication changes both to Published and Public and is
  one-way for ordinary creators. Creators may maintain or abandon published
  content; trusted moderation may archive it. Abandonment retains content and
  references while making public attribution generic. Archival retains the
  row and dependent history but removes the content from ordinary user-facing
  flows.
- **ProjectType:** `projectType`, `projectTypeName`.
- **ProjectSubType:** `projectSubType`, its parent project type, and subtype
  name.
- **Review:** `reviewID`, author/user ID, required rating (1–5), optional
  review text, review date, and optional review image/media when represented;
  associated with a Pattern or Tutorial.
- Authenticated users may read all Project Types and Subtypes. Ordinary users
  do not maintain these trusted reference catalogs; administrators do so
  manually for now. Subtypes may eventually include Other where appropriate;
  Project Types do not use a generic Other. Requests for new entries are
  deferred.
- Authenticated users may read Reviews only while their associated content is
  eligible for ordinary viewing. Authors may create Reviews as themselves,
  edit only rating/review text, and delete their own Reviews. Multiple Reviews
  per author/content are allowed. Archived-content Reviews remain stored but
  hidden, including from their authors.

## User relationships to content

- **UserPattern:** `userPatternID`, user ID, `patternID`, current status
  (`NOT_STARTED`, `IN_PROGRESS`, or `COMPLETED`), nullable Saved timestamp
  (`saved_at`), percent progress, and created/started/completed dates. Saved
  state is independent of progress, so a Pattern may be Saved or not Saved in
  any progress state. This describes the user's current relationship to the
  Pattern.
- **UserTutorial:** `userTutorialID`, `tutorialID`, current status
  (`NOT_STARTED`, `IN_PROGRESS`, or `COMPLETED`), nullable Saved timestamp
  (`saved_at`), percent progress, and created/started/completed dates. Saved
  state is independent of progress, so a Tutorial may be Saved or not Saved in
  any progress state. This describes the user's current relationship to the
  Tutorial.
- `remixedFromPatternId` identifies only the direct source Pattern. It is
  Pattern metadata and does not apply to Tutorials; ancestry-chain traversal
  is not defined here.
- Current completion can change when a user restarts content. It is not the
  same as historical completion recorded by a HistoryItem.

## Users

- **PublicUser:** authenticated identity with public username and approved
  avatar/profile image, plus Patterns and Tutorials that are independently
  eligible for community reads. Do not expose email, authentication/security
  data, Saved/In Progress content, Inventory, History, Stats, or other private
  account data through a public profile. `profiles.is_anonymized` globally
  masks the profile identity. A Pattern or Tutorial with
  `author_abandoned_at` populated uses generic attribution for that content
  only; it does not anonymize the profile or the creator's other active content.
  Internal identity and foreign-key relationships remain.
- **AuthenticatedUser:** private authentication information. Keep
  authentication data separate from public profile data.

UnWind requires an authenticated account to access application data. Community
content is readable by authenticated non-owners, not by anonymous users.
Profile owners may read their own application profile and ordinarily edit only
approved public identity fields. Email/password/security changes belong to
Supabase Auth.

## Inventory

- **InventoryItem:** `inventoryItemID`, name, creator/owner, notes, brand,
  color, type, size, SKU, quantity, unit, and associated vendors.
- **Vendor:** `vendorID`, `vendorName`. Authenticated users may read the shared
  Vendor catalog and associate Vendors with their own Inventory Items.
  Ordinary users cannot maintain Vendor rows; trusted administrators do so
  manually for now. Vendor requests are deferred.

Inventory Items, their Vendor associations, and media metadata are private to
their owner. Storage object access requires corresponding Storage policies.

## Statistics

- **UserStats:** one row per profile, keyed by the user's ID, storing
  `dailyStreak`, `longestStreak`, and `lastActivityDate`. The user may read
  only their own row; direct client writes are not allowed. Streak changes use
  controlled functions or trusted server logic.

Projects completed, Patterns created, Tutorials created/completed, Reviews
created, Project Types made, and materials logged are derived from source
records rather than persisted UserStats counters. Archived History occurrences
remain included in aggregate completion totals. The calendar-day/time-zone
rule for streaks remains unresolved.

## History occurrences

- A user's History is an ordered collection of HistoryItems; there is no
  separate parent `UserHistory` record in the database.
- **HistoryItem:** one occurrence of working on a Pattern or Tutorial, with
  its own ID, user identity, content reference, status, and start/end/completion
  dates.

`historyItemID` is the unique identity of one occurrence.
The HistoryItem references the underlying Pattern or Tutorial, while current
progress is stored separately in UserPattern or UserTutorial.
Multiple HistoryItems may reference the same underlying content. A completed
historical occurrence remains completed if the current content is restarted;
it must not be overwritten by current UserPattern/UserTutorial state.
`occurredOn` records when the occurrence happened and supports chronological
History behavior.

The intended History transitions are authoritative in `DATABASE_SCHEMA.md`:
restarting In Progress content from 0% abandons the current occurrence and
creates a new In Progress occurrence; removing content from In Progress
abandons the occurrence and returns current progress to Not Started; restarting
Completed content creates a new occurrence. These transitions do not change
Saved. History persistence is not implemented in the current mock.

Authenticated users may read only their own UserPattern, UserTutorial, and
History rows. Ordinary clients do not directly mutate these rows; transactional
backend functions preserve current-state and History consistency. Archived
content references remain stored but are excluded from ordinary content and
History views.

## Presentation data

Preview-card accent colors are not domain/data-model fields. They are
calculated from the item's current visible position in a rendered list and
recalculated after search or filtering.
