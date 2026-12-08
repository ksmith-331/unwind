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
  historical completion.
- **ProjectType:** `projectType`, `projectTypeName`.
- **ProjectSubType:** `projectSubType`, its parent project type, and subtype
  name.
- **Review:** `reviewID`, author/user ID, required rating (1–5), optional
  review text, review date, and optional review image/media when represented;
  associated with a Pattern or Tutorial.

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

- **PublicUser:** `userID`, associated authenticated identity, public
  username, avatar path, created/updated dates, and relationships to
  UserPatterns, UserTutorials, InventoryItems, UserStats, and UserHistory.
- **AuthenticatedUser:** private authentication information. Keep
  authentication data separate from public profile data.

## Inventory

- **InventoryItem:** `inventoryItemID`, name, creator/owner, notes, brand,
  color, type, size, SKU, quantity, unit, and associated vendors.
- **Vendor:** `vendorID`, `vendorName`.

## Statistics

- **UserStats:** `userStatsID`, `dailyStreak`, `longestStreak`,
  `projectsCompleted`, `projectsCreated`, `reviewsCreated`,
  `tutorialsCreated`, `tutorialsCompleted`, `projectTypesMade`, and
  `materialsLogged`.

Both `tutorialsCreated` and `tutorialsCompleted` are required and represent
different statistics.

## History occurrences

- **UserHistory:** `userHistoryID` and an ordered collection of HistoryItems.
- **HistoryItem:** `historyItemID`, `itemID`, `itemType` (`Pattern` or
  `Tutorial`), `isComplete`, and `occurredOn`.

`historyItemID` is the unique identity of one occurrence.
`itemID` identifies the referenced UserPattern or UserTutorial relationship.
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

## Presentation data

Preview-card accent colors are not domain/data-model fields. They are
calculated from the item's current visible position in a rendered list and
recalculated after search or filtering.
