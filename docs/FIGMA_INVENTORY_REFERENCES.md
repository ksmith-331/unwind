# UnWind Figma Inventory References (Phase 5.5)

## Figma source identifiers

- File key: `viWcGTG7kWj4sVKb779fKX`
- Page: `App`
- Page node ID: `1898:1191`

## Nodes inspected

- Create Inventory: `2387:3214`
- Edit Inventory: `2387:3471`
- Crop Image: `2387:3576` (reference only; not used for implementation flow)
- Invalid Item Name: `2389:3657`

## Create Inventory (`2387:3214`)

- Header: `Create Inventory Item`
- Required field label: `Item Name (required)`
- Optional text fields:
  - `Brand`
  - `Color`
  - `Type`
  - `Size/Length`
  - `SKU`
  - `Notes`
- Vendor section:
  - Label: `Stocked At`
  - Add control text: `Add Store...`
- Image section:
  - `Thumbnail Image`
  - Helper text: `Select 1 Primary Image`
  - CTA: `Upload Image`
  - `Additional Images`
  - Helper text: `Select up to 2 additional images`
  - CTA: `Upload Image`
- Primary submit CTA: `Create Inventory Item`

## Edit Inventory (`2387:3471`)

- Header: `Edit Inventory Item`
- Required field label: `Item Name (required)`
- Same optional fields and image section structure as Create Inventory.
- Vendor chips shown in mock:
  - `Michaels`
  - `Amazon`
  - `JOANN Fabrics`
  - `Walmart`
  - plus `Add Store...`
- Submit CTA: `Update Inventory Item`
- Image cards include remove `X` affordances in the mock.

## Crop Image (`2387:3576`) — reference only

- Dialog title: `Crop Photo`
- Primary action: `Confirm`
- Back affordance: leading arrow
- Frame shown as 294px wide card with crop box controls.

Implementation note for Phase 5.5:
- The crop mockup is intentionally not used directly.
- Image handling continues to follow the existing square-crop tooling patterns already used in review/profile flows.

## Invalid Item Name notice (`2389:3657`)

- Title: `Invalid Item Name`
- Body copy (exact): `Please create a unique name for your inventory item before saving.`
- Action: `OK`
