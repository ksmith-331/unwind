# UnWind Design System

This document is authoritative for production visual and design rules.
Figma provides visual reference, but finalized production requirements in
this document and `PRODUCT_SPEC.md` take precedence.

## Scope and visual authority

Current product target: portrait phones on iOS and Android, light theme.
Manrope is the production font. Figma color variables inform the palette;
legacy named styles, Area Variable, Inter, and SF Pro references do not
override production tokens.

## Typography

Use Manrope through the shared typography system. Prefer this semantic scale
instead of reproducing incidental Figma font sizes:

| Variant | Size | Weight |
| --- | ---: | --- |
| Display | 36 | Bold / 700 |
| Heading 1 | 30 | Bold / 700 |
| Heading 2 | 24 | Bold / 700 |
| Heading 3 | 20 | SemiBold / 600 |
| Body | 16 | Regular / 400 |
| Body Strong | 16 | SemiBold / 600 |
| Body Small | 14 | Regular / 400 |
| Body Small Strong | 14 | SemiBold / 600 |
| Caption | 12 | Regular / 400 |
| Button | 16 | SemiBold / 600 |

## Colors

| Color | Value | Semantic use |
| --- | --- | --- |
| Orange | `#F26340` | Primary action |
| Light Blue | `#90D3D0` | Secondary action |
| Yellow | `#F5BD21` | Highlight |
| Blue | `#122F3A` | Navigation and primary text |
| White | `#FCFCFC` | App background and surfaces |
| Gray | `#F0EFEF` | Muted surface and borders |
| Black / Overlay | `#000000` | Overlay and dark text |

Use semantic theme tokens rather than raw brand colors in route styles.

## Spacing, radii, and surfaces

Use the established spacing scale: 0, 4, 8, 10, 12, 16, 24, 32.
Established corner radii are 8, 10, 20, 24, 30, and pill (999). Prefer these
tokens unless a design needs a meaningful exception. Add shadows only where
the screen design supports them.

## Background texture

Ordinary textured app screens use
`assets/images/brand/background-texture.png` at 20% opacity, tiled/repeated,
never stretched. Opacity belongs only to the texture layer and must not fade
foreground content.

The status area uses the actual screen background: navy SubTabs surfaces
continue behind the system status icons, while textured screens continue their
woven/decorative treatment behind the status area. Full-window decorative
layers may extend behind status areas and beyond foreground bounds; keep
foreground content within its normal safe-area insets. The root app shell owns
one mounted textile texture beneath public auth, Landing, and authenticated
routes, so it remains stable through those route transitions. Profile Home,
Inventory, Patterns, Tutorials, Stats, and History are textured; Settings and
intentionally plain/light screens paint their own untextured surfaces.

Do not use the texture on Pattern detail, Tutorial detail, Inventory detail,
tracking workspaces, or editing workspaces unless a future specific design
explicitly overrides this rule.

## Authentication surfaces

The woven texture persists across the public Welcome, Sign In, Register, and
Forgot Password flow and remains mounted when moving from auth into Landing.
Welcome and auth forms use independent, full-window decorative brand-color
shapes; keep decoration out of accessibility traversal and do not clip it to
safe-area content. The UnWind logo stays in a consistent fixed bottom region
across these surfaces. Auth forms use visible labels above inputs, white
input/card surfaces, navy text, and shared Manrope typography. Use
keyboard-aware scrolling on forms so focused fields and actions remain
reachable on small screens.

Secondary auth navigation uses small, underlined, left-aligned text links with
comfortable touch targets. The development-only Sign In bypass is visually
secondary to production actions and must not imply real authentication.

## MainNavigationBar

The bar has three equal-width sections in Projects, Discover, Profile order.

- Inactive section: Blue fill and white icon.
- Active Projects: Light Blue fill and black icon.
- Active Discover: Orange fill and black icon.
- Active Profile: Yellow fill and black icon.
- Landing uses the same bar with no active section.
- Each active segment's fill continues through its own share of the actual
  bottom safe-area inset; inactive segments remain navy through that inset.
- Keep icons centered in the 48 px visible interaction region above the inset.

## SubTabs and persistent shells

SubTabs use a navy background, white labels, and a yellow active indicator
that slides between tabs. The section shell, background, and SubTabs remain
mounted while sibling child content changes; child content fades out before
navigation and fades in afterward. Shells support two or three tabs.

Groups:

- Projects: In Progress / Saved
- Discover: Create / Learn
- Profile Library: Inventory / Patterns / Tutorials
- Profile Stats + History: Stats / History

Active SubTab labels retain their semibold weight; inactive labels are regular
weight. The main navigation bar's visible colored body is compact (48 px);
device bottom safe-area inset is additional and remains separate.

Use the shared neutral elevation treatment for raised neutral surfaces:
`shadowOpacity: 0.32`, `shadowRadius: 5`, and Android `elevation: 6`, with a
black shadow and a 3 px vertical offset. It should remain soft and visible
against the woven background. Components with intentional solid colored
offset shadows retain those shadows and do not receive the neutral treatment
as a second shadow.

## SearchInput

The common search presentation has a search icon, text input, a conditional
clear X when the query is non-empty, and the canonical filter icon. The X is
an accessible **Clear search** control. There is no microphone or production
voice-search feature. Search text is case-insensitive where implemented;
filters may be added in a future capability.

## Wide preview cards and positional accents

Wide Pattern, Tutorial, and History preview cards use a thumbnail on the
left and a navy information region with a title and difficulty indicator.
Show a completion checkmark only when appropriate to the content's semantics.

The colored bottom accent is presentation state, not content data. Assign it
by current visible list position, starting at index zero:

1. Orange (`primaryAction`)
2. Light Blue (`secondaryAction`)
3. Yellow (`highlight`)
4. Repeat

Recalculate the sequence after search or filtering so the first visible result
always uses Orange. Never store this accent on Pattern, Tutorial, HistoryItem,
or other domain data.

## Media and crop behavior

Preserve original image sources and meaningful source composition; never
stretch or distort them. Pattern and Tutorial thumbnails use one centered
`cover` fit in their viewport, preserving source aspect ratio and cropping
only as needed to fill the container. Avoid additional scaling or crop logic
in thumbnail presentations. Detail presentation remains unchanged. The same
stable content ID uses the same underlying media across detail, list, compact,
project, Discover, Profile, and History appearances. Future user-defined
focal-point/crop controls are deferred.

## Completion indicators

Current-content completion is derived from the current UserPattern or
UserTutorial state and may disappear when content is restarted. Historical
completion belongs to an individual History occurrence and remains recorded
after a restart. These are separate concepts; one shared completion boolean
must not drive both.

Publication status is distinct from current or historical completion. When a
publication status is shown with an icon, its text label must also be visible
and accessible. A published check indicator is not a content-completion check.

## Shared StreakCard

The same visual StreakCard is used on Landing and Stats. Its streak value is
dynamic user progress; encouragement text is derived from that streak and may
be refined as product behavior evolves.

## Settings

Settings uses a conventional, vertically scrolling grouped-list presentation
on a plain light background. Do not use the ordinary screen texture,
decorative ellipses, FAB, SubTabs, or MainNavigationBar. Use Manrope, restrained
navy text, muted secondary text, and subtle row separators with minimal
brand-color accents. Rows may use chevrons, value text, or standard native
Switch controls. A focused top back header provides a comfortable accessible
back target and a clear screen title.

## Floating action button

Where a FAB/action tray is specified, it is fixed within its section shell.
Tapping the FAB toggles the tray; tapping outside dismisses it without
activating content underneath. It closes when navigating away or changing the
relevant subtab, while its shell persists across sibling subviews where
applicable. Planned tray actions do not imply those actions are currently
functional. Stats and History have no FAB.

## Content detail overlays

Pattern, Tutorial, and Inventory details use a full-window black scrim at 40%
opacity over the still-mounted origin. The scrim covers the app content,
SubTabs, FAB, MainNavigationBar, and bottom safe area; nothing beneath it is
interactive while the overlay is open.

The detail card rises from the bottom and uses the UnWind Gray
(`theme.colors.mutedSurface`, `#F0EFEF`) surface, rounded top corners, and an
appropriate shadow/elevation. Do not use the ordinary
textile background texture inside the popup. Keep the header and contextual
action bar fixed around the body. Main detail prefers a bounded, non-scrolling
body; use bounded media, up to two title lines with ellipsis, and truncated
Description/Reviews previews. On small screens or with larger text, only the
body may scroll while the header and action bar remain fixed. Internal
informational pages may scroll.

Detail popups are horizontally centered with a modest external inset that
leaves the scrim visible on both sides. Inside the popup, use one consistent
horizontal content column for the header, primary media, metadata, and preview
rows. Primary media fills that usable width, remains centered, and preserves
its aspect ratio. Space the preview, metadata, Description, and Reviews as
distinct body sections with deliberate rhythm. Popup height follows its
content where practical and is capped by the available safe screen height,
leaving visible scrim above the card.

The main detail popup clamps its preferred content height between a reusable
minimum and the available safe maximum. Its body does not scroll when measured
content fits; scrolling activates only for genuine overflow. Internal
informational pages retain independent scrolling.

Internal pages of one detail overlay share the same outer card height and body
region. Switching between Main, Description, and Reviews does not resize or
reposition the card; the fixed header and reserved footer remain in place,
while each page scrolls only within the shared body region when its content
overflows.

Inventory detail uses a dedicated body presentation: a horizontal pair of
equal-width, rounded photos; a compact structured metadata surface; wrapping,
informational vendor chips; and pressable Notes and Restock preview cards.
Inventory metadata, photos, and preview cards use white surfaces with a
subtle drop shadow. Vendor chips use the UnWind Light Blue, Orange, and Yellow
tokens in the Figma sequence.
Main, Notes, and Restock retain the same popup height, fixed header, and
reserved action-bar region. The Inventory body scrolls only when its measured
content overflows; internal Notes and Restock pages scroll independently when
needed. Keep Inventory-specific content out of the Pattern/Tutorial rating,
review, and progress presentation.

Numeric ratings remain unchanged as source data. Render full, half, and empty
stars by rounding only the visual value to the nearest half star. Full stars
are solid filled, half stars are visibly half-filled, and empty stars are
unfilled or muted. Expose a rating row as one accessible value that
communicates the unrounded rating. The Main detail Reviews preview shows the
visual stars and review count, not the numeric average; the average remains
available to accessibility.
Detail action bars are compact, centered, single-row groups whose width grows
with their action count without exceeding the available content width. Keep
touch targets comfortable while compacting visual spacing.
Saved content uses a filled bookmark and the action label **Remove from Saved**;
unsaved content uses an unfilled bookmark and **Save**. Progress actions are
Start for Not Started; Continue, Restart, and Complete for In Progress; and
Restart for Completed. Restart while In Progress presents restart from 0%,
remove from In Progress, and cancel choices. There is no dedicated
Remove-from-In-Progress action-bar icon.

Ownership actions are Edit and Delete for owned Patterns and Tutorials, and
Remix with the Pencil-style icon for eligible non-owned Patterns. Non-owned
Tutorials have no Edit or Remix action. Hide ownership-management actions from
the detail action bar while content is In Progress; provide them in the
tracking environment options instead.

When Pattern remix ancestry is present, show a link in Pattern metadata and
the Description page using `Remixed From: [pattern name] by [pattern author]`.
Tutorials have no Remix metadata.

## Accessibility

Interactive controls need useful labels, semantic state, and adequate touch
targets. Difficulty and completion should be understandable without relying
on color alone. Decorative graphics and textures are excluded from
accessibility.
