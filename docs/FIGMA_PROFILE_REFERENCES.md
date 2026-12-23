# Figma Profile References (Phase 5.2)

## File and page identifiers

- File key: `viWcGTG7kWj4sVKb779fKX`
- Page: `App`
- Page node ID: `1898:1191`

## Target node

- Edit Profile: `2390:3815`

## Nodes inspected in this phase

- `2390:3815` (Edit Profile frame)
- Child details from `get_metadata` for:
  - Back icon container and icon (`2390:3824`, `2390:3825`)
  - Avatar label and avatar group (`2390:3856`, `2390:3932`)
  - Username field and input (`2390:3826`, `2390:3828`)
  - Update Profile button (`2390:3880`)
- Interaction summary from `get_interaction_context`:
  - Back arrow (`2390:3825`) navigates away from Edit Profile

## Layout and spacing

- Frame size: `375 x 842`
- Screen title region:
  - Back icon: `32 x 32` at approximately `(20, 70)`
  - Title text starts around `x=61`, `y=69`
- Main content alignment:
  - Horizontal content width: `325`
  - Avatar label row starts around `y=125`
  - Avatar center region starts around `y=150`
  - Username field row starts around `y=278`
  - Primary button starts around `y=381`

## Typography and colors

- Title uses Manrope bold styling (mapped to existing heading token usage in-app).
- Form labels and username text use Manrope regular body styling.
- Primary text color corresponds to UnWind blue (`#122F3A`).
- Primary action button uses UnWind blue background with light text.

## Avatar presentation

- Avatar display is circular.
- Avatar display diameter is approximately `103`.
- Small top-right control is shown on avatar state with an existing image:
  - Dark navy rounded square, about `19 x 19`
  - White “X” icon
- Product behavior from v5.3 text:
  - Existing avatar state uses remove (`X`) control.
  - After removal, placeholder state shows `+` control for image selection.

## Form fields

- Username field uses a labeled single-line input.
- Input container is approximately `325 x 40`.
- Input radius visually aligns with the shared small radius style.

## Button styling

- “Update Profile” is a centered primary action button.
- Button dimensions in this frame: approximately `272 x 40`.
- Dark/navy fill with light text.

## Navigation behavior

- Back arrow is an explicit interactive control.
- Edit Profile is a standard screen-level route (not a popup/modal overlay in this node).

## Shared design adaptation notes

- Implementation should map Figma styling to existing UnWind theme tokens:
  - `theme.colors.navigation` for dark/navy surfaces
  - `theme.colors.primaryText` for body/title text
  - Existing radius and spacing tokens
- Existing reusable Phase 5.1 alert components should handle discard/notice messaging for this flow.

## Measurements not directly available / uncertain

- Exact text line-heights and kerning from runtime font rendering are approximated through existing typography tokens.
- Figma interaction list included hidden tab interactions that are not relevant to the Edit Profile product flow.
- This phase intentionally did not pull unrelated App page nodes or additional avatar editor/crop overlay nodes.
