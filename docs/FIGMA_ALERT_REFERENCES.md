# UnWind Figma Alert References (Phase 5.1)

## Figma source identifiers

- File key: `viWcGTG7kWj4sVKb779fKX`
- Page: `App`
- Page node ID: `1898:1191`

MCP access was verified in this phase using `figma-whoami` and targeted node reads.

## Relevant alert nodes

### Confirmation alerts

- Delete Review: `2387:3122`
- Exit Without Saving Review: `2387:3567`
- Change Email Confirmation: `2391:4027`
- Change Password Confirmation: `2391:4088`
- Delete Account Confirmation: `2392:4112`

### Notice / acknowledgement alerts

- Invalid Item Name: `2389:3657`
- Change Email Acknowledgement: `2401:933`
- Change Password Acknowledgement: `2391:4060`
- Delete Account Acknowledgement: `2392:4105`

## Nodes inspected in this phase

Representative required reads:

- `2387:3122` (Delete Review)
- `2387:3567` (Exit Without Saving Review)
- `2389:3657` (Invalid Item Name)
- `2401:933` (Change Email Acknowledgement)

Additional variation check:

- `2392:4112` (Delete Account Confirmation, long-content confirmation variant)

Non-inspected but tracked for future use:

- `2391:4027`, `2391:4088`, `2391:4060`, `2392:4105`

## Shared design patterns observed

- Alerts are centered pop-ups over dimmed background content.
- Base card width is consistently `294` px in inspected nodes.
- Card surface is white (`#FCFCFC`) with subtle shadow.
- Card corner radius is `10` px.
- Title is centered, bold Manrope, `20` px, navy (`#122F3A`).
- Body text is centered Manrope regular, `14` px, navy (`#122F3A`), with ~1.4 line height.
- Buttons are `40` px tall with `8` px corner radius.
- Default button fill is navy (`#122F3A`) with light text (`#F5F5F5`).
- Confirmations use two side-by-side action buttons in the mockups; notices use one centered acknowledgement button.

## Variant-specific notes

- Delete/Exit confirmations (`2387:3122`, `2387:3567`):
  - Card height: `181` px
  - Two buttons, each `83 x 40`
- Invalid Item Name notice (`2389:3657`):
  - Card height: `165` px
  - Single `OK` button: `97 x 40`
- Change Email acknowledgement (`2401:933`):
  - Card height: `186` px
  - Single `OK` button: `97 x 40`
- Delete Account confirmation (`2392:4112`):
  - Long-text variant with larger card height (`308` px)
  - Includes emphasized final sentence in body and two `83 x 40` buttons

## Layout, spacing, and positioning guidance

- Alerts are vertically and horizontally centered.
- Keep outside margins for smaller devices (do not hard-pin card edges).
- Support dynamic card height for longer copy, with bounded max height and scroll when needed.
- Keep message and action groups separated with consistent vertical spacing.

## Background dimming

- Product spec text (App Documents v5.3) explicitly states alerts dim all content below.
- Exact dim color/opacity token is not explicitly provided in inspected node metadata output.
- Adaptation used in code: existing UnWind overlay pattern (`theme.colors.overlay` with alpha), matching current app modal behavior.

## Destructive action styling guidance

- Inspected Figma confirmation samples use the same navy button style for Yes/No.
- For reusable behavior, destructive actions are supported as a semantic variant in code (for high-risk actions and future flows), while default actions remain navy to match current examples.

## Interaction behavior guidance

- Confirmations: explicit user choice before destructive or state-reset actions.
- Notices: acknowledgement-only flow with configurable label (default `OK`).
- Alerts should support:
  - outside-tap/back dismissal when allowed by flow
  - non-dismissible mode when acknowledgement is required
  - duplicate-submit prevention for async actions
  - safe-area-aware placement and readable text scaling

## Uncertain or unavailable measurements

- Exact background dim token value from Figma variables was not returned in inspected output.
- Exact vertical offsets from full-page frames are treated as reference-only; implementation uses centered, responsive positioning for cross-device behavior.
