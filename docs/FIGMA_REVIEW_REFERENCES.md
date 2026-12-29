# UnWind Figma Review References (Phase 5.4)

## Figma source identifiers

- File key: `viWcGTG7kWj4sVKb779fKX`
- Page: `App`
- Page node ID: `1898:1191`

## Nodes inspected

- Create Review: `2387:502`
- Edit Review: `2387:3280`
- Delete Review confirmation: `2387:3122`
- Exit Without Saving confirmation: `2387:3567`

## Create Review (`2387:502`)

- Header title: `Create Review`
- Form card: white surface with border and subtle shadow
- Rating label text: `Rating (required)`
- Rating input: 5-star row, unfilled by default
- Review field label: `Review`
- Review placeholder: `Review...`
- Image field label: `Image`
- Empty image call-to-action: `Upload Image`
- Primary button label: `Submit Review`
- Back affordance: leading back arrow, closes overlay interaction

## Edit Review (`2387:3280`)

- Header title: `Edit Review`
- Rating label text: `Rating (required)`
- Rating input: prefilled stars (example node shows 4 selected)
- Review field label: `Review`
- Prefilled sample text: `Super cute! Looks awesome on my backpack.`
- Image field label: `Image`
- Image container supports removing current image via top-right `X` affordance
- Primary button label: `Update Review`
- Back affordance: leading back arrow, closes overlay interaction

## Delete Review confirmation (`2387:3122`)

- Title: `Delete Review`
- Body copy (exact): `Are you sure you’d like to permanently delete you review? You will not be able to recover it later.`
- Actions: `Yes` and `No`
- Alert card: 294px width, white surface, 10px radius, centered

## Exit Without Saving confirmation (`2387:3567`)

- Title: `Exit Without Saving`
- Body copy (exact): `Are you sure you’d like to stop editing? All unsaved changes will be lost.`
- Actions: `Yes` and `No`
- Alert card: same visual treatment as Delete confirmation

## Interaction notes

- Create Review interaction context includes back-arrow click -> close overlay.
- Edit Review interaction context includes back-arrow click -> close overlay.
- Edit Review image area includes an image click interaction in prototype data, but no additional production behavior requirements beyond review image editing affordance were specified for Phase 5.4.
