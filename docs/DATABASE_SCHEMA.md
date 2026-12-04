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
profiles.id = auth.users.id
```

The application must never expose or copy authentication secrets into the
`public` schema.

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
  archived or abandoned.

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
  foreign key -> auth.users.id
  on delete: restrict
```

`id` is also the authenticated identity. Do not add a separate
`authenticated_user_id`.

```text
username
  text
  not null
  unique
```

Usernames should be compared case-insensitively at the application and database
levels. The implementation may use `citext` or a unique index on
`lower(username)`.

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

- Publicly readable profile fields should be limited to fields intended for
  display, such as username and avatar.
- A user may update only their own profile.
- Profile creation should occur as part of account setup.
- Account deletion must not cascade-delete published authored content, reviews,
  history, remixes, or attribution relationships.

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

Initially, project types should be maintained by trusted application
administration rather than ordinary users.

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
- the public interface displays the author as Anonymous;
- the internal creator relationship remains intact for referential integrity
  and moderation;
- the Pattern may remain publicly readable if it was already public and is not
  archived.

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

Drafts are available only to their creator.

Private Patterns are available only to their creator unless a future sharing
model is added.

Archived Patterns remain in the database but are excluded from normal public
queries.

### Ownership behavior

- An active creator may edit their own Pattern.
- Someone other than the creator may Remix a public, published, non-archived
  Pattern.
- A Remix creates a new Pattern owned by the current user.
- A new Remix should default to `DRAFT` and `PRIVATE`.
- Remixing does not copy Reviews, Saved state, progress state, or History.
- Authorship abandonment does not transfer ownership to another user.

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

Has the same authorship-abandonment meaning as on Patterns.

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

### Ownership behavior

- Active creators may edit their Tutorials.
- Non-owners cannot edit Tutorials.
- Tutorial Remix is not currently supported.
- Abandoned Tutorial authors display as Anonymous.
- Archived Tutorials retain dependent data.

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

Users may read and modify only their own `user_patterns` rows.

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

Users may read and modify only their own `user_tutorials` rows.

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

Users may read only their own History.

History lifecycle changes should preferably occur through transactional
database functions rather than unrelated client-side writes.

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

- Users may create Reviews under their own identity.
- Users may update or remove only their own Reviews.
- Public Review reads require the associated content to be public, published,
  and non-archived.
- Moderation access is separate from ordinary user access.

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

Inventory Items are private to their owner.

Users may create, read, update, and delete only their own Inventory Items.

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

Users may manage vendor associations only for Inventory Items they own.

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
  check: display_order >= 0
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

Users may manage media only for Inventory Items they own.

Storage policies must use the same ownership boundary.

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

Users may read their own Stats.

Streak mutations should occur through controlled database functions or trusted
server-side logic rather than arbitrary client updates.

---

# Archival and account abandonment

## Content abandonment

When a user abandons a published Pattern or Tutorial:

- the content row remains stored;
- `author_abandoned_at` is populated;
- the user loses editing rights;
- public attribution displays Anonymous;
- remix, review, progress, and history references remain valid;
- the content may remain public unless separately archived.

This operation should be irreversible through the ordinary client unless a
future moderation workflow says otherwise.

## Content archival

When moderation archives content:

- `archived_at` is populated;
- `archive_reason` may be populated;
- the content is removed from Discover and ordinary public views;
- new Saves, Starts, Reviews, and Remixes should be blocked;
- existing state and references remain stored;
- History occurrences remain available for statistics;
- archived content does not appear in the ordinary History screen.

Archival is preferred over physical deletion.

## Account deletion

Account deletion must be designed separately from normal content deletion.

Published content and its references must not be deleted through cascading
foreign keys.

A future account-deletion workflow should:

1. anonymize the retained profile identity;
2. mark authored public content as abandoned;
3. remove or privatize user-private data according to the final privacy policy;
4. preserve required referential records without retaining unnecessary personal
   information.

The first Supabase implementation should use restrictive foreign keys for
published authored content so accidental user deletion cannot cascade through
community data.

---

# Progress transactions

Progress mutations affect both current state and History and should therefore be
atomic.

Recommended database operations:

```text
start_pattern
restart_pattern
remove_pattern_from_progress
complete_pattern
save_pattern
remove_pattern_from_saved
```

Equivalent Tutorial operations should exist.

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

Enable Row Level Security on every application table exposed through Supabase.

## Publicly readable content

Anonymous or authenticated reads may access only content that is:

```text
publication_status = PUBLISHED
visibility = PUBLIC
archived_at is null
```

## Creator-owned content

Creators may read their own Draft, Private, and Published content.

Creators may update their content only while:

```text
created_by = auth.uid()
author_abandoned_at is null
archived_at is null
```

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

## Reviews

Authenticated users may insert Reviews where:

```text
user_id = auth.uid()
```

Users may update or remove only Reviews they created.

Multiple Reviews from the same user for the same content are permitted.

## Moderation

Moderator access should not be modeled by trusting client-supplied booleans.

The exact moderation role design is deferred, but archival operations must be
restricted to trusted moderation or server-side code.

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
18. transactional progress functions
19. development seed data
20. generated TypeScript database types

Do not connect app screens directly to partially secured tables. Complete and
test Row Level Security for each implementation slice before replacing that
slice's mock data.