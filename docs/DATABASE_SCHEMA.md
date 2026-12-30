# UnWind Database Schema

## Purpose

This document defines the planned PostgreSQL schema for UnWind's Supabase
backend.

It is the authoritative reference for:

- PostgreSQL table and column names
- data types
- nullability
- defaults
- primary and foreign keys
- uniqueness and check constraints
- deletion behavior
- archival behavior
- ownership boundaries
- row-level security expectations

Product behavior remains documented separately. This file translates those
requirements into a relational data model.

This document describes the intended schema. It is not itself a migration.

---

## Naming conventions

Database identifiers use `snake_case`.

Examples:

```text
user_patterns
project_type_id
created_at
```

All primary keys use PostgreSQL `uuid`.

All application timestamps use `timestamptz`, not `timestamp`, so stored times
remain unambiguous across time zones.

Standard timestamp columns are:

```text
created_at
updated_at
started_at
completed_at
saved_at
archived_at
```

Storage file references are stored as `text` paths. They are not UUIDs.

Application tables live in the `public` schema unless a later migration
explicitly establishes another application schema.

---

## Supabase-managed systems

### Authentication

Supabase Auth manages authentication identities.

The application must not create a duplicate `authenticated_users` table.

Application profiles use the same UUID as the corresponding Supabase Auth user:

```text
profiles.id = auth.users.id (shared identifier, not a required foreign key)
```

The application must never expose or copy authentication secrets into the
`public` schema.

An account is required to access UnWind. The `anon` role receives no access to
application tables. “Public” or “community-readable” content means content
readable by authenticated UnWind users who do not own it; it does not mean
anonymous access.

### Storage

Supabase Storage stores uploaded images and other media.

Application records store the relevant bucket-relative storage path as `text`.

The database should not store public URLs as canonical media identifiers because
delivery URLs may change. The app should resolve a stored path into an
appropriate URL when reading media.

---

## Required extensions

UUID defaults may use:

```sql
gen_random_uuid()
```

The migration must ensure the required PostgreSQL support is available before
using this default.

---

## Enumerations

### `project_status`

```text
NOT_STARTED
IN_PROGRESS
COMPLETED
```

This enum describes the current user-specific progress state of a Pattern or
Tutorial.

### `publication_status`

```text
DRAFT
PUBLISHED
```

This enum describes whether creator-authored content is ready for publication.

### `content_visibility`

```text
PUBLIC
PRIVATE
```

This enum describes who may discover content.

Publication status and visibility are independent:

- A draft should only be available to its creator.
- A published private item remains creator-controlled and non-discoverable.
- A published public item may appear in community discovery when it is not
  archived. Author abandonment anonymizes public attribution but does not by
  itself make otherwise eligible content unreadable.

### `history_status`

```text
IN_PROGRESS
COMPLETED
ABANDONED
```

This enum describes one specific tracking occurrence:

- `IN_PROGRESS`: the current occurrence is active.
- `COMPLETED`: the occurrence was completed.
- `ABANDONED`: the occurrence ended when the user removed the content from In
  Progress.

Do not confuse an abandoned history occurrence with abandoned creator content.
They are separate concepts.

---

# Tables

## `profiles`

Stores the public application profile associated with a Supabase Auth identity.

### Columns

```text
id
  uuid
  primary key
```

`id` is also the authenticated identity. Do not add a separate
`authenticated_user_id`.

```text
username
  text
  not null
  unique
```

Usernames are 3 through 30 ASCII letters, digits, underscores, or hyphens
(`^[A-Za-z0-9_-]+$`). Account setup trims leading and trailing whitespace
before validation and storage, preserves the remaining case, and does not
silently remove invalid characters. Uniqueness is case-insensitive and is
enforced by the existing unique index on `lower(username)`.

```text
avatar_path
  text
  nullable
```

Bucket-relative Supabase Storage path for the user's avatar.

```text
is_anonymized
  boolean
  not null
  default false
```

Marks a retained profile whose account identity has been anonymized.

```text
created_at
  timestamptz
  not null
  default now()
```

```text
updated_at
  timestamptz
  not null
  default now()
```

### Relationships

A profile may:

- create Patterns
- create Tutorials
- own Inventory Items
- write Reviews
- hold user-specific Pattern state
- hold user-specific Tutorial state
- own History occurrences
- hold one User Stats row

These relationships are represented by foreign keys on the related tables.
They are not columns on `profiles`.

### Security

- Only authenticated users may access application profile data. Other
  authenticated users may see only public identity/attribution information:
  username, avatar/profile image, and Patterns or Tutorials that are themselves
  eligible for community reads.
- The public profile surface must not expose email, authentication information,
  Saved content, In Progress content, Inventory, History, Stats, or other
  account/security information. Email, password, and authentication security
  data belong to Supabase Auth, not `profiles`.
- A user may read their own profile data required by the application and may
  ordinarily edit only `username` and `avatar_path`.
- Ordinary clients must not write `id`, `is_anonymized`, `created_at`, or
  `updated_at`. Email, password, and security changes belong to Supabase Auth.
- Profile creation must use the authenticated account-setup operation
  documented below; ordinary clients must not directly insert profiles.
- When `profiles.is_anonymized` is true, the user's public profile identity is
  globally masked as “Anonymous User” with a generic avatar. Content abandonment
  is separate and applies only to the specific Pattern or Tutorial whose
  `author_abandoned_at` is populated. Its attribution must display “Anonymous
  User” with a generic avatar; the creator's profile and other active content
  retain their normal public identity unless the profile itself is anonymized.
  Retain internal identity and foreign-key relationships; do not erase creator
  references to anonymize display.
- RLS controls row access, not column projection. Prefer a safe public-profile
  projection/view or narrowly selected application query over exposing the
  whole row if private columns are added. No projection is defined by this
  schema.
- Account deletion/anonymization must not cascade-delete published authored
  content, Reviews, History, Remixes, or attribution relationships.

---

## `project_types`

Stores top-level crafting categories.

Examples may include Crochet, Knitting, Embroidery, and Friendship Bracelets.

### Columns

```text
id
  uuid
  primary key
  default gen_random_uuid()
```

```text
name
  text
  not null
  unique
```

```text
created_at
  timestamptz
  not null
  default now()
```

### Security

Authenticated users may read all Project Types. Ordinary users may not insert,
update, or delete them. Maintenance is trusted administrator/moderator work;
for the current phase it may be performed manually through database/Supabase
administration. No moderator UI or client moderator role is required.

Users may eventually request new Project Types; request/moderation workflow is
deferred. Project Types must not use a generic `Other` type because a type may
determine compatible tracking/editing functionality.

---

## `project_subtypes`

Stores optional subcategories beneath a Project Type.

### Columns

```text
id
  uuid
  primary key
  default gen_random_uuid()
```

```text
project_type_id
  uuid
  not null
  foreign key -> project_types.id
  on delete: restrict
```

```text
name
  text
  not null
```

```text
created_at
  timestamptz
  not null
  default now()
```

### Constraints

```text
unique(project_type_id, name)
```

A Pattern or Tutorial's subtype, when present, must belong to its selected
Project Type. This relationship may be validated through application logic or a
database trigger because a simple foreign key does not compare the parent type
on the content row.

### Security

Authenticated users may read all Project Subtypes. Ordinary users may not
insert, update, or delete them. Maintenance is trusted administrator/moderator
work and may be performed manually through database/Supabase administration;
no moderator UI is required.

Users may eventually request new Project Subtypes; request/moderation workflow
is deferred. Subtypes should eventually include a generic `Other` option where
appropriate. Do not seed that option as part of schema planning.

---

## `patterns`

Stores creator-authored Pattern metadata.

Pattern tracking structure is intentionally deferred until actual tracking and
editing requirements are designed.

### Columns

```text
id
  uuid
  primary key
  default gen_random_uuid()
```

```text
project_type_id
  uuid
  not null
  foreign key -> project_types.id
  on delete: restrict
```

```text
project_subtype_id
  uuid
  nullable
  foreign key -> project_subtypes.id
  on delete: restrict
```

```text
name
  text
  not null
```

```text
description
  text
  nullable
```

```text
difficulty
  smallint
  nullable
  check: difficulty between 1 and 3
```

```text
created_by
  uuid
  not null
  foreign key -> profiles.id
  on delete: restrict
```

```text
remixed_from_pattern_id
  uuid
  nullable
  foreign key -> patterns.id
  on delete: restrict
```

`remixed_from_pattern_id` identifies the direct remix source. If Pattern C is
remixed from Pattern B, which was remixed from Pattern A, C points to B.

```text
publication_status
  publication_status
  not null
  default DRAFT
```

```text
visibility
  content_visibility
  not null
  default PRIVATE
```

```text
preview_media_path
  text
  nullable
```

Bucket-relative Storage path for the primary Pattern image.

```text
author_abandoned_at
  timestamptz
  nullable
```

When populated:

- the former author may no longer edit the Pattern;
- attribution for this Pattern displays “Anonymous User” with a generic avatar.
  Use this Pattern row's `author_abandoned_at` when presenting the creator from
  the safe public-profile projection; do not anonymize the creator's profile or
  other content;
- the internal creator relationship remains intact for referential integrity
  and moderation;
- the Pattern may remain publicly readable if it was already public and is not
  archived.

Abandonment is distinct from archival. Retain the Pattern and all Reviews,
Remix relationships, Saved/current-state rows, History, and Stats references.
Abandonment must be performed by a controlled database function or trusted
operation; ordinary clients must not directly write `author_abandoned_at`.

```text
archived_at
  timestamptz
  nullable
```

When populated, the Pattern is removed from public discovery and ordinary
content views.

Archival must not delete:

- remix relationships
- Reviews
- user progress state
- History occurrences
- completion statistics

```text
archive_reason
  text
  nullable
```

Optional internal moderation reason.

```text
created_at
  timestamptz
  not null
  default now()
```

```text
updated_at
  timestamptz
  not null
  default now()
```

### Constraints

```text
check(remixed_from_pattern_id is null or remixed_from_pattern_id <> id)
```

A Pattern cannot directly remix itself.

### Visibility behavior

Community discovery should include only Patterns that are:

```text
publication_status = PUBLISHED
visibility = PUBLIC
archived_at is null
```

These reads are available only to authenticated users; `anon` has no
application-table access. Drafts are available only to their creator.

Private Patterns are available only to their creator unless a future sharing
model is added.

Creators may read their own Draft, Private, and Published Patterns while they
are not archived. Other authenticated users may read only eligible community
Patterns. Archived Patterns remain stored but cannot be opened through ordinary
user-facing content flows.

### Ownership behavior

- An active creator may edit their own Pattern.
- Someone other than the creator may Remix a public, published, non-archived
  Pattern.
- A Remix creates a new Pattern owned by the current user.
- A new Remix should default to `DRAFT` and `PRIVATE`.
- Remixing does not copy Reviews, Saved state, progress state, or History.
- Authorship abandonment does not transfer ownership to another user.

### Publication lifecycle

New user-created Patterns begin as `DRAFT` and `PRIVATE`. Before first
publication, the creator may edit the Pattern normally. Publishing changes it
to `PUBLISHED` and `PUBLIC`.

For the ordinary creator workflow, publication is one-way: do not allow
`PUBLISHED` to return to `DRAFT`, or `PUBLIC` to return to `PRIVATE` after
public publication. This avoids making other users' Saved, In Progress,
Review, History, or Remix relationships unexpectedly inaccessible.

After publication, creators may continue maintaining the public Pattern or
abandon it. Trusted moderation may archive it when necessary. Do not add a
“was once public” column for this rule. Publication/lifecycle transitions
should use a controlled database function or equivalent trusted operation so
arbitrary client updates cannot bypass the one-way rule.

---

## `tutorials`

Stores creator-authored Tutorial metadata.

Tutorial structure is intentionally deferred until its editing and viewing
requirements are designed.

### Columns

```text
id
  uuid
  primary key
  default gen_random_uuid()
```

```text
project_type_id
  uuid
  not null
  foreign key -> project_types.id
  on delete: restrict
```

```text
project_subtype_id
  uuid
  nullable
  foreign key -> project_subtypes.id
  on delete: restrict
```

```text
name
  text
  not null
```

```text
description
  text
  nullable
```

```text
difficulty
  smallint
  nullable
  check: difficulty between 1 and 3
```

```text
created_by
  uuid
  not null
  foreign key -> profiles.id
  on delete: restrict
```

```text
publication_status
  publication_status
  not null
  default DRAFT
```

```text
visibility
  content_visibility
  not null
  default PRIVATE
```

```text
preview_media_path
  text
  nullable
```

```text
author_abandoned_at
  timestamptz
  nullable
```

Has the same item-specific authorship-abandonment meaning as on Patterns.
When populated, attribution for this Tutorial displays “Anonymous User” with a
generic avatar; this does not globally anonymize the creator's profile or other
content.

```text
archived_at
  timestamptz
  nullable
```

Archived Tutorials are excluded from public discovery and ordinary History
views but retained for references and statistics.

```text
archive_reason
  text
  nullable
```

```text
created_at
  timestamptz
  not null
  default now()
```

```text
updated_at
  timestamptz
  not null
  default now()
```

### Visibility behavior

Community discovery should include only Tutorials that are:

```text
publication_status = PUBLISHED
visibility = PUBLIC
archived_at is null
```

These reads are available only to authenticated users; `anon` has no
application-table access. Creators may read their own Draft, Private, and
Published Tutorials while they are not archived. Other authenticated users may
read only eligible community Tutorials. Archived Tutorials cannot be opened
through ordinary user-facing content flows.

### Ownership behavior

- Active creators may edit their Tutorials.
- Non-owners cannot edit Tutorials.
- Tutorial Remix is not currently supported.
- A Tutorial with `author_abandoned_at` populated uses generic “Anonymous User”
  attribution with a generic avatar for that Tutorial only; the creator's
  profile and other active content are not globally anonymized.
- Archived Tutorials retain dependent data.

New user-created Tutorials begin as `DRAFT` and `PRIVATE`. Before first
publication, the creator may edit normally. Publishing changes the Tutorial to
`PUBLISHED` and `PUBLIC`; ordinary creators may not reverse either transition.
After publication, creators may maintain or abandon the Tutorial, and trusted
moderation may archive it. Enforce lifecycle transitions through a controlled
function or equivalent trusted operation.

---

## `user_patterns`

Stores one user's current relationship with one Pattern.

This row represents current state, not historical attempts.

### Columns

```text
id
  uuid
  primary key
  default gen_random_uuid()
```

```text
user_id
  uuid
  not null
  foreign key -> profiles.id
  on delete: cascade
```

```text
pattern_id
  uuid
  not null
  foreign key -> patterns.id
  on delete: restrict
```

```text
status
  project_status
  not null
  default NOT_STARTED
```

```text
percent_progress
  numeric(5,2)
  not null
  default 0
  check: percent_progress between 0 and 100
```

```text
saved_at
  timestamptz
  nullable
```

A non-null value means the Pattern is Saved.

```text
started_at
  timestamptz
  nullable
```

Start time of the current progress run.

```text
completed_at
  timestamptz
  nullable
```

Completion time of the current progress run.

```text
created_at
  timestamptz
  not null
  default now()
```

```text
updated_at
  timestamptz
  not null
  default now()
```

### Constraints

```text
unique(user_id, pattern_id)
```

Recommended state checks:

```text
NOT_STARTED:
  percent_progress = 0
  completed_at is null

IN_PROGRESS:
  started_at is not null
  completed_at is null
  percent_progress between 0 and 100

COMPLETED:
  percent_progress = 100
  completed_at is not null
```

These state checks may be implemented through a database constraint or through
transactional database functions if direct check constraints become too rigid.

### Saved-state behavior

Saving and progress are independent.

A Pattern may be:

- Saved and Not Started
- Saved and In Progress
- Saved and Completed
- unsaved in any progress state

Starting, restarting, completing, or removing from In Progress must not modify
`saved_at`.

### Security

Authenticated users may read only their own `user_patterns` rows. Ordinary
clients must not directly insert, update, or delete these rows. The authenticated
transactional functions perform Start, Restart, Remove from In Progress,
Complete, Save, and Remove from Saved while preserving current-state and History
consistency atomically.

---

## `user_tutorials`

Stores one user's current relationship with one Tutorial.

### Columns

```text
id
  uuid
  primary key
  default gen_random_uuid()
```

```text
user_id
  uuid
  not null
  foreign key -> profiles.id
  on delete: cascade
```

```text
tutorial_id
  uuid
  not null
  foreign key -> tutorials.id
  on delete: restrict
```

```text
status
  project_status
  not null
  default NOT_STARTED
```

```text
percent_progress
  numeric(5,2)
  not null
  default 0
  check: percent_progress between 0 and 100
```

```text
saved_at
  timestamptz
  nullable
```

```text
started_at
  timestamptz
  nullable
```

```text
completed_at
  timestamptz
  nullable
```

```text
created_at
  timestamptz
  not null
  default now()
```

```text
updated_at
  timestamptz
  not null
  default now()
```

### Constraints

```text
unique(user_id, tutorial_id)
```

Apply the same current-state checks and Saved-state independence rules used for
`user_patterns`.

### Security

Authenticated users may read only their own `user_tutorials` rows. Ordinary
clients must not directly insert, update, or delete these rows. The authenticated
transactional functions perform Start, Restart, Remove from In Progress,
Complete, Save, and Remove from Saved while preserving current-state and History
consistency atomically.

---

## `history_items`

Stores individual tracking occurrences.

There is no separate `user_history` table. A user's ordered set of
`history_items` is their History.

### Columns

```text
id
  uuid
  primary key
  default gen_random_uuid()
```

```text
user_id
  uuid
  not null
  foreign key -> profiles.id
  on delete: cascade
```

```text
pattern_id
  uuid
  nullable
  foreign key -> patterns.id
  on delete: restrict
```

```text
tutorial_id
  uuid
  nullable
  foreign key -> tutorials.id
  on delete: restrict
```

```text
status
  history_status
  not null
  default IN_PROGRESS
```

```text
started_at
  timestamptz
  not null
  default now()
```

```text
ended_at
  timestamptz
  nullable
```

```text
completed_at
  timestamptz
  nullable
```

```text
created_at
  timestamptz
  not null
  default now()
```

### Constraints

Exactly one content foreign key must be populated:

```text
check(
  (pattern_id is not null and tutorial_id is null)
  or
  (pattern_id is null and tutorial_id is not null)
)
```

Recommended lifecycle checks:

```text
IN_PROGRESS:
  ended_at is null
  completed_at is null

COMPLETED:
  ended_at is not null
  completed_at is not null

ABANDONED:
  ended_at is not null
  completed_at is null
```

Only one active occurrence should exist for a given user/content pair. This
should be enforced with partial unique indexes:

```text
unique active occurrence for (user_id, pattern_id)
where status = IN_PROGRESS and pattern_id is not null
```

```text
unique active occurrence for (user_id, tutorial_id)
where status = IN_PROGRESS and tutorial_id is not null
```

### Occurrence creation rules

Create a new occurrence whenever content transitions into `IN_PROGRESS`,
including:

- Start from Not Started
- Restart from Completed
- Start again after removal from In Progress

When an in-progress item is restarted to 0% but remains In Progress:

- close the previous occurrence as `ABANDONED`;
- create a new `IN_PROGRESS` occurrence.

This interpretation treats each restart as a new attempt and preserves the
previous incomplete attempt.

When content is removed from In Progress:

- keep the existing occurrence;
- set the occurrence to `ABANDONED`;
- set `ended_at`;
- set the current user-content status to `NOT_STARTED`;
- reset current progress to 0;
- leave Saved state unchanged.

When content is completed:

- set the active occurrence to `COMPLETED`;
- populate `ended_at` and `completed_at`;
- update the current user-content row to `COMPLETED`;
- set current progress to 100;
- leave Saved state unchanged.

### Archived-content behavior

History occurrences pointing to archived Patterns or Tutorials:

- remain stored;
- remain included in aggregate statistics;
- are excluded from the ordinary History screen;
- are not returned by standard History view queries.

The History UI should filter joined content where `archived_at is not null`.

### Security

Authenticated users may read only their own History. Ordinary clients must not
directly insert, update, or delete `history_items`.

History lifecycle changes occur through the authenticated transactional RPCs
rather than unrelated client-side writes. The RPCs preserve current-state and
History consistency atomically.

---

## `reviews`

Stores Reviews for Patterns and Tutorials.

Users may submit multiple Reviews for the same item. There is intentionally no
unique constraint on user/content pairs.

### Columns

```text
id
  uuid
  primary key
  default gen_random_uuid()
```

```text
user_id
  uuid
  not null
  foreign key -> profiles.id
  on delete: restrict
```

```text
pattern_id
  uuid
  nullable
  foreign key -> patterns.id
  on delete: restrict
```

```text
tutorial_id
  uuid
  nullable
  foreign key -> tutorials.id
  on delete: restrict
```

```text
rating
  numeric(2,1)
  not null
  check: rating between 1 and 5
```

```text
review_text
  text
  nullable
```

```text
image_path
  text
  nullable
  check: when present, must match
         {user_id}/{review_id}/{filename}.{jpg|jpeg|png|webp}
```

```text
created_at
  timestamptz
  not null
  default now()
```

```text
updated_at
  timestamptz
  not null
  default now()
```

### Constraints

Exactly one content foreign key must be populated:

```text
check(
  (pattern_id is not null and tutorial_id is null)
  or
  (pattern_id is null and tutorial_id is not null)
)
```

There is no uniqueness constraint involving `user_id`, `pattern_id`, or
`tutorial_id`.

### Archived-content behavior

Reviews remain stored when their Pattern or Tutorial is archived.

Archived content and its Reviews are excluded from ordinary public views.

### Security

- Only authenticated users may read Reviews, and only while the associated
  Pattern or Tutorial is currently available for ordinary viewing:
  `PUBLISHED`, `PUBLIC`, and not archived. If content is archived, ordinary
  users—including the Review author—must not see its Reviews. Retain Review
  rows internally.
- Authenticated users may create Reviews only as themselves and only for
  eligible `PUBLISHED`, `PUBLIC`, non-archived content. Multiple Reviews by
  the same user for the same content remain allowed.
- Review authors may update their own `rating` and `review_text`, and may
  optionally update `image_path`, and may delete their own Reviews. Image
  paths use owner/review-scoped storage keys so each Review references at most
  one optional image. Ordinary clients must not directly change Review
  identity, author, content references, or timestamps. The existing `updated_at`
  trigger records edits; no separate modified timestamp is required.
- Review images are stored in the private `review-images` Storage bucket with
  a 5 MB limit and allowed MIME types `image/jpeg`, `image/png`, and
  `image/webp`. Storage object write/delete permissions are owner-scoped.
  Storage reads are gated by Review visibility so image access matches Review
  read eligibility (`PUBLISHED`, `PUBLIC`, non-archived reviewed content).
- Trusted moderators may delete any Review. This is a future trusted/admin
  operation; do not implement a client-side moderator role. Review reporting
  and moderation workflow are deferred.

---

## `inventory_items`

Stores private Inventory Items owned by one user.

### Columns

```text
id
  uuid
  primary key
  default gen_random_uuid()
```

```text
user_id
  uuid
  not null
  foreign key -> profiles.id
  on delete: cascade
```

```text
name
  text
  not null
```

```text
notes
  text
  nullable
```

```text
brand
  text
  nullable
```

```text
color
  text
  nullable
```

```text
item_type
  text
  nullable
```

Use `item_type` rather than `type` to avoid an overly generic column name.

```text
size
  text
  nullable
```

```text
sku
  text
  nullable
```

```text
quantity
  numeric(12,3)
  nullable
  check: quantity >= 0
```

Quantity should be numeric rather than integer because craft inventory may be
measured fractionally.

```text
unit
  text
  nullable
```

```text
created_at
  timestamptz
  not null
  default now()
```

```text
updated_at
  timestamptz
  not null
  default now()
```

### Security

Inventory Items are private to their authenticated owner; `anon` has no access.

Users may create, read, update, and delete only their own Inventory Items.

### Constraints

Inventory item names must be unique per owner, case-insensitively:

```text
unique index inventory_items_user_id_name_lower_key
  on (user_id, lower(name))
```

---

## `vendors`

Stores reusable vendor names.

### Columns

```text
id
  uuid
  primary key
  default gen_random_uuid()
```

```text
name
  text
  not null
  unique
```

```text
created_at
  timestamptz
  not null
  default now()
```

Vendor URL and product-specific purchase URLs are deferred until Restock
behavior is designed.

### Security

Authenticated users may read all Vendors to associate them with their own
Inventory Items. Ordinary users may not insert, update, or delete Vendor rows.
Trusted administrators/moderators maintain the shared catalog; for now,
maintenance may be performed manually through database/Supabase
administration, with no moderator UI.

Users may eventually request new Vendors; request/moderation workflow is
deferred. A generic `Other` Vendor may be available when a required Vendor is
not yet listed. Do not seed it as part of schema planning.

---

## `inventory_item_vendors`

Associates Inventory Items with Vendors.

### Columns

```text
inventory_item_id
  uuid
  not null
  foreign key -> inventory_items.id
  on delete: cascade
```

```text
vendor_id
  uuid
  not null
  foreign key -> vendors.id
  on delete: restrict
```

```text
created_at
  timestamptz
  not null
  default now()
```

### Primary key

```text
primary key(inventory_item_id, vendor_id)
```

### Security

Authenticated users may manage vendor associations only through Inventory
Items they own. `anon` has no access.

---

## `inventory_item_media`

Stores one or more images associated with an Inventory Item.

### Columns

```text
id
  uuid
  primary key
  default gen_random_uuid()
```

```text
inventory_item_id
  uuid
  not null
  foreign key -> inventory_items.id
  on delete: cascade
```

```text
storage_path
  text
  not null
```

```text
display_order
  integer
  not null
  default 0
  check: display_order between 0 and 2
```

```text
created_at
  timestamptz
  not null
  default now()
```

### Constraints

```text
unique(inventory_item_id, display_order)
```

```text
unique(inventory_item_id, storage_path)
```

### Security

Authenticated users may manage media metadata only through Inventory Items
they own. `anon` has no access.

Storage itself requires separate policies using the same ownership boundary.

Inventory media objects are stored in the private `inventory-images` Storage
bucket with a 5 MB file-size limit and JPEG/PNG/WebP MIME restrictions.
Storage object policies require owner-scoped folder paths and owner-scoped
read/delete so clients can clean up replaced/removed files after metadata
changes. Application writes should use canonical bucket-relative paths in the
form `{owner_user_id}/{inventory_item_id}/{filename}.(jpg|jpeg|png|webp)`.

---

## `user_stats`

Stores streak-related values that are not safely derived from simple record
counts.

Other totals should be calculated from source tables until performance evidence
justifies cached counters.

### Columns

```text
user_id
  uuid
  primary key
  foreign key -> profiles.id
  on delete: cascade
```

No separate `id` is required because each profile has at most one stats row.

```text
daily_streak
  integer
  not null
  default 0
  check: daily_streak >= 0
```

```text
longest_streak
  integer
  not null
  default 0
  check: longest_streak >= 0
```

```text
last_activity_date
  date
  nullable
```

This should be `date`, not `timestamptz`, if streaks are based on calendar days.
The exact time-zone policy for determining the user's current day must be
defined before streak updates are implemented.

```text
updated_at
  timestamptz
  not null
  default now()
```

### Derived statistics

The following should initially be calculated from source records:

```text
projects completed
patterns created
tutorials created
tutorials completed
reviews created
project types made
materials logged
```

Completion totals should count completed History occurrences, including
occurrences whose source content was later archived.

### Security

Authenticated users may read only their own Stats. `anon` has no access.

Ordinary clients may not insert, update, or delete Stats. Streak mutations
should occur through controlled database functions or trusted server-side
logic rather than arbitrary client updates. The calendar-day/time-zone policy
remains unresolved and must be defined before streak updates are implemented.

---

# Archival and account abandonment

## Content abandonment

When a user abandons a published Pattern or Tutorial:

- the content row remains stored;
- `author_abandoned_at` is populated;
- the user loses editing rights;
- attribution for the specific abandoned Pattern or Tutorial displays
  “Anonymous User” with a generic avatar; old username/avatar are not shown for
  that content;
- remix, review, progress, and history references remain valid;
- the content may remain public unless separately archived.

Retain the creator foreign-key relationship internally. Abandonment is not
archival and does not by itself remove otherwise eligible content from
community reads. This operation must use a controlled database function or
trusted operation; ordinary clients must not directly write
`author_abandoned_at`. It should be irreversible through the ordinary client.

No abandonment function is implemented or exposed to application clients yet.
Ordinary clients have no column grant on `author_abandoned_at`. The
trusted abandonment workflow will be designed with account deletion; until
then, only manual development fixtures set the column directly. The data model
and read behavior below already honor it.

## Content author display and review summary read models

Clients must not derive creator attribution from `public_profiles` alone, which
only reflects `profiles.is_anonymized`. Use these `security_barrier` views
(owned by postgres, readable by `authenticated`, applying the same readability
predicate as the Pattern/Tutorial SELECT policies so unreadable content yields
no row):

- `pattern_author_display` / `tutorial_author_display`: `pattern_id` or
  `tutorial_id`, `creator_id`, `username`, `avatar_path`, `is_anonymous`. When
  `author_abandoned_at` is set or the profile is anonymized, `username` is
  `Anonymous User` and `creator_id` and `avatar_path` are NULL.
- `pattern_review_summaries` / `tutorial_review_summaries`: content ID,
  `review_count` (integer, 0 when none) and `average_rating`
  (`numeric(3,2)`, NULL when there are no reviews). Reviews count only while the
  content is PUBLISHED and PUBLIC.

Ownership must still be derived from `created_by = auth.uid()` on the content
row. `patterns.created_by` and `tutorials.created_by` remain readable on
community content, so these views do not hide the creator UUID from a client
that reads the content table directly; avoid selecting `created_by` for
abandoned content in application queries.

## Content archival

When moderation archives content:

- `archived_at` is populated;
- `archive_reason` may be populated;
- the content is removed from Discover and cannot be opened through ordinary
  user-facing content flows;
- new Saves, Starts, Reviews, and Remixes are blocked;
- existing Saved/current-state rows, History occurrences, Reviews, and Remix
  relationships remain stored;
- History occurrences remain available for statistics;
- archived content does not appear in the ordinary History screen;
- an existing Remix remains valid if its source is archived; the UI may show
  the source as unavailable without exposing archived content.

Only trusted administrator/moderator operations may set `archived_at` or
`archive_reason`. Ordinary clients cannot archive or unarchive content. These
fields require restricted column grants and/or controlled trusted operations;
RLS alone does not restrict writes to selected columns.

Archival is retained-but-hidden/inaccessible, not physical deletion. Do not
delete Reviews, History, state, or Remixes when content is archived.

## Account deletion

Account deletion is separate from normal content deletion and is implemented as
trusted service-only workflow.

Published/community content and its references must not be deleted through
cascading foreign keys.

The account-deletion workflow:

1. derives the target account from a verified caller JWT in a trusted edge
   operation;
2. requires short-lived, single-use, user-bound deletion confirmation proof
   after password verification;
3. consumes proof exactly once before deletion execution;
4. anonymizes retained profile identity and marks retained authored content as
   abandoned;
5. removes private user data while preserving required referential records;
6. persists cleanup metadata for retry/finalization recovery.

Published/community content is retained by restrictive foreign keys on authored
content, Reviews, and remix relationships; account deletion must not cascade
through these records.

Profile anonymization and account deletion are trusted lifecycle operations.
Ordinary users cannot directly delete profiles or write `is_anonymized`.

Profile retention after Auth deletion is supported by design: `profiles.id`
continues to share the same UUID value as the former Auth user, but no foreign
key to `auth.users` is required.

Implemented service-only RPCs for deletion/recovery:

- `issue_account_deletion_proof`
- `consume_account_deletion_proof`
- `perform_account_deletion_db`
- `finalize_account_deletion`
- `recover_account_deletion_finalization_for_user`
- `recover_pending_account_deletion_finalizations`

Only service-role execution is allowed for deletion/finalization/recovery RPCs.
Client roles must not call these RPCs directly.

Retention/deletion behavior:

- retained anonymously: published/public Patterns and Tutorials, Reviews,
  remix relationships, and review images in `review-images`
- deleted: Auth identity, private/draft authored rows when FK-safe, Inventory
  rows/media, Inventory Storage images, History, Stats, saved/progress
  relationships, and profile avatar image

Review-image visibility stays policy-gated to visible reviewed content
(`PUBLISHED`, `PUBLIC`, non-archived). Retained review images do not bypass
review/content visibility rules.

## Physical deletion

Published/community content should not normally be physically deleted through
the ordinary user workflow. Prefer author abandonment or trusted moderator
archival. A never-published Draft with no external references may eventually
be eligible for physical deletion, but that exception is deferred until a
content-management slice validates it. Do not implement hard-delete functions
as part of RLS.

---

# Account setup

`public.complete_profile_setup(username text)` is the narrow account-setup RPC.
It accepts no user ID: it derives the caller from `auth.uid()`, requires that
the caller's Auth email is verified, and rejects setup if that caller already
has a profile. It trims outer whitespace, validates the username rules above,
and preserves the submitted case.

The function inserts `profiles.id = auth.uid()` and the requested username,
then creates the caller's `user_stats` row using its schema defaults in the
same transaction. A failure creating either row rolls back both. It returns
the created profile row and exposes no Auth secrets.

Because ordinary authenticated clients have no direct profile or Stats INSERT
permission, this function uses `SECURITY DEFINER` with a fixed
`search_path = pg_catalog` and schema-qualified database objects. EXECUTE is
revoked from `PUBLIC`, `anon`, and `service_role`, and granted only to
`authenticated`. `service_role` does not need this RPC; trusted service
operations are outside this client account-setup flow. Do not weaken profiles
or Stats RLS/grants to support account setup.

## Progress transactions

Progress mutations affect both current state and History and should therefore be
atomic.

Ordinary clients must not directly mutate `user_patterns`, `user_tutorials`,
or `history_items`. Authenticated users may read only their own rows. The
authenticated RPCs validate the caller through `auth.uid()`, keep current
state and History consistent in one transaction, and require an eligible,
non-archived target for every operation. Cleanup of Saved relationships for
archived or otherwise inaccessible content is deferred.

Implemented database operations:

```text
start_pattern
restart_pattern
remove_pattern_from_progress
complete_pattern
save_pattern
remove_pattern_from_saved
```

The equivalent Tutorial RPCs are `start_tutorial`, `restart_tutorial`,
`remove_tutorial_from_progress`, `complete_tutorial`, `save_tutorial`, and
`remove_tutorial_from_saved`.

Each operation should update all affected rows within one database transaction.

## Start

Starting Not Started content:

- upserts the current user-content row;
- sets status to `IN_PROGRESS`;
- sets progress to 0;
- sets `started_at`;
- clears `completed_at`;
- creates a new `IN_PROGRESS` History occurrence;
- leaves Saved state unchanged.

## Restart when Not Started

`restart_pattern` and `restart_tutorial` reject `NOT_STARTED` content. Restart
is defined only for current `IN_PROGRESS` or `COMPLETED` state; use Start for
Not Started content.

## Restart while In Progress

Restarting to 0%:

- closes the active History occurrence as `ABANDONED`;
- creates a new `IN_PROGRESS` History occurrence;
- keeps current status `IN_PROGRESS`;
- resets progress to 0;
- refreshes `started_at`;
- clears `completed_at`;
- leaves Saved state unchanged.

## Restart after Completion

- creates a new `IN_PROGRESS` History occurrence;
- changes current status from `COMPLETED` to `IN_PROGRESS`;
- resets progress to 0;
- refreshes `started_at`;
- clears `completed_at`;
- leaves Saved state unchanged.

## Remove from In Progress

- closes the active occurrence as `ABANDONED`;
- changes current status to `NOT_STARTED`;
- resets progress to 0;
- clears `started_at`;
- clears `completed_at`;
- leaves Saved state unchanged.

## Complete

- closes the active occurrence as `COMPLETED`;
- changes current status to `COMPLETED`;
- sets progress to 100;
- sets `completed_at`;
- leaves Saved state unchanged.

## Save and unsave

Saving sets `saved_at` when it is null.

Removing from Saved sets `saved_at` to null.

Neither operation changes progress or History.
Repeated Save and removal calls are safe. Save preserves an existing non-null
`saved_at`; removing from Saved with no current-state row is a no-op and does
not create one.

---

# Updated timestamps

Tables with `updated_at` should use a shared database trigger that sets
`updated_at = now()` before each update.

Target tables include:

```text
profiles
patterns
tutorials
user_patterns
user_tutorials
reviews
inventory_items
user_stats
```

---

# Recommended indexes

Foreign keys are not automatically sufficient for every application query.
Create indexes for expected filters and joins.

Recommended initial indexes:

```text
patterns(created_by)
patterns(project_type_id)
patterns(project_subtype_id)
patterns(remixed_from_pattern_id)
patterns(publication_status, visibility, archived_at)

tutorials(created_by)
tutorials(project_type_id)
tutorials(project_subtype_id)
tutorials(publication_status, visibility, archived_at)

user_patterns(user_id, status)
user_patterns(user_id, saved_at)
user_patterns(pattern_id)

user_tutorials(user_id, status)
user_tutorials(user_id, saved_at)
user_tutorials(tutorial_id)

history_items(user_id, started_at desc)
history_items(pattern_id)
history_items(tutorial_id)

reviews(pattern_id, created_at desc)
reviews(tutorial_id, created_at desc)
reviews(user_id)

inventory_items(user_id)
inventory_item_media(inventory_item_id, display_order)
```

Full-text search indexes are deferred until the initial read paths are working.

---

# Row-level security summary

Enable Row Level Security on every application table exposed through
Supabase. UnWind requires an authenticated account to access the application:
the `anon` role receives no application-table access. Community/public reads
mean reads by authenticated users who do not own the content.

## Content reads and creator access

Authenticated users may read Patterns and Tutorials that are:

```text
publication_status = PUBLISHED
visibility = PUBLIC
archived_at is null
```

Creators may additionally read their own Draft, Private, and Published content
while it is not archived. Other authenticated users may read only eligible
community content. Abandoned content may remain community-readable when
otherwise eligible, but public attribution must be generic. Archived content
is retained but unavailable through ordinary content flows.

Creators may update their content only while:

```text
created_by = auth.uid()
author_abandoned_at is null
archived_at is null
```

Ordinary creator updates must not write moderation-only `archived_at` or
`archive_reason`, or `author_abandoned_at`. Use restricted column grants and/or
controlled functions. New user-created content begins Draft/Private.
Publication changes it to Published/Public and is one-way for ordinary
creators; implement lifecycle changes through a controlled function or
equivalent trusted operation.

## Profiles

Only authenticated users may access profile information. Other authenticated
users may see only public identity/attribution information: username,
avatar/profile image, and content that independently satisfies its public-read
policy. Profile owners may read their own application profile and ordinarily
update only username and avatar path. Email/password/security data remain in
Supabase Auth. Private user relationships are not part of a public profile.

RLS is row-level and does not provide column projection. Use a safe public
profile projection/view or narrowly selected query; do not expose whole profile
rows when private/internal columns are present. The safe public-profile view
masks identity only when `profiles.is_anonymized` is true. For content with
`author_abandoned_at` populated, application presentation must instead use that
specific Pattern/Tutorial row to display “Anonymous User” with a generic avatar;
this must not mask the creator's profile or other active content. Retain
internal references. Profile creation and account anonymization belong to
trusted account lifecycle operations.

## Reference catalogs

Authenticated users may read all Project Types, Project Subtypes, and Vendors.
Ordinary users may not insert, update, or delete these shared catalogs. Trusted
administrator/moderator maintenance is manual through database/Supabase
administration for the current phase; no client moderator role or UI is
required. Request workflows are deferred.

## Private user data

The following are owner-only:

```text
user_patterns
user_tutorials
history_items
inventory_items
inventory_item_vendors
inventory_item_media
user_stats
```

Authenticated users may read only their own rows. Inventory Items, their
Vendor associations, and media metadata may be created, updated, or deleted
only through Inventory Items they own. Storage requires separate policies.

## Progress, History, and Stats

Ordinary clients may not directly insert, update, or delete `user_patterns`,
`user_tutorials`, or `history_items`. Authenticated users may read only their
own rows. Start, Restart, Remove from In Progress, Complete, Save, and Remove
from Saved use the authenticated transactional RPCs. They preserve
current-state and History consistency atomically and require eligible,
non-archived content.

Authenticated users may read only their own Stats. They have no direct Stats
write access; streak changes use controlled functions or trusted server logic.
Derived totals come from source records.

## Reviews

Only authenticated users may read Reviews, and only while their associated
content is currently eligible for ordinary viewing. This includes Review
authors; archived-content Reviews remain stored but hidden from ordinary
users.

Authenticated users may create Reviews as themselves for eligible
`PUBLISHED`, `PUBLIC`, non-archived content. Authors may update their own
rating/review text, optionally set/remove one `image_path`, and delete their
own Reviews. Ordinary clients may not change Review identity, author, content
references, or timestamps. Multiple Reviews per user/content remain allowed.
Trusted moderators may delete any Review through future trusted/admin
operations.

## Moderation

Ordinary application clients have no moderator mutation permissions. Do not
trust client-supplied `isModerator` or similar booleans. Moderator/admin data
maintenance is manual through trusted database/Supabase administration in the
current phase. No moderator UI or role implementation is required yet.

Only trusted administrator/moderator operations may archive/unarchive content,
write `archived_at`/`archive_reason`, or perform moderator Review deletion.
Abandonment also requires a controlled database function or trusted operation.
Future reports, request queues, dashboard, and moderator-role implementation
are deferred.

RLS controls row access, not field-level writes. Restricted column grants
and/or controlled database functions are required for moderation-only,
identity, and lifecycle fields.

---

# Deferred schema

Do not create placeholder columns such as:

```text
pattern_details
tutorial_details
```

until the actual Pattern tracking, Pattern editing, Tutorial viewing, and
Tutorial editing structures are designed.

Also deferred:

- Pattern step/row structures
- Tutorial step structures
- user-defined crop/focal metadata
- content sharing for private items
- moderation request forms
- vendor shopping URLs
- notifications
- content tags
- comments beyond Reviews
- draft version history
- a generalized media table for Pattern/Tutorial galleries

The initial schema should support the current application without prematurely
constraining those later systems.

---

# Initial implementation order

Recommended migration order:

1. PostgreSQL enums and shared trigger functions
2. `profiles`
3. `project_types`
4. `project_subtypes`
5. `patterns`
6. `tutorials`
7. `user_patterns`
8. `user_tutorials`
9. `history_items`
10. `reviews`
11. `inventory_items`
12. `vendors`
13. `inventory_item_vendors`
14. `inventory_item_media`
15. `user_stats`
16. indexes
17. Row Level Security policies
18. account-setup function
19. transactional progress functions
20. development seed data
21. generated TypeScript database types

Do not connect app screens directly to partially secured tables. Complete and
test Row Level Security for each implementation slice before replacing that
slice's mock data.