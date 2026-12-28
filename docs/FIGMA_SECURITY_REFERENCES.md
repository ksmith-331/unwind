# Figma Security References (Phase 5.3)

## File and page identifiers

- File key: `viWcGTG7kWj4sVKb779fKX`
- Page: `App`
- Page node ID: `1898:1191`

## Screen and alert nodes

- Change Email screen: `2391:3933`
- Change Email confirmation alert: `2391:4027` (referenced from existing [FIGMA_ALERT_REFERENCES.md](C:/Users/Owner/Coursework/honors-project/unwind/docs/FIGMA_ALERT_REFERENCES.md))
- Change Email acknowledgement alert: `2401:933` (referenced from existing [FIGMA_ALERT_REFERENCES.md](C:/Users/Owner/Coursework/honors-project/unwind/docs/FIGMA_ALERT_REFERENCES.md))
- Change Password confirmation alert: `2391:4088` (referenced from existing [FIGMA_ALERT_REFERENCES.md](C:/Users/Owner/Coursework/honors-project/unwind/docs/FIGMA_ALERT_REFERENCES.md))
- Change Password acknowledgement alert: `2391:4060` (referenced from existing [FIGMA_ALERT_REFERENCES.md](C:/Users/Owner/Coursework/honors-project/unwind/docs/FIGMA_ALERT_REFERENCES.md))

## Nodes inspected in this phase

- `2391:3933` (Change Email frame)
- `2391:4027` (Change Email confirmation alert)
- `2401:933` (Change Email acknowledgement alert)
- `2391:4088` (Change Password confirmation alert)
- `2391:4060` (Change Password acknowledgement alert)
- Child metadata nodes:
  - Back icon: `2391:3942`, `2391:3943`
  - Current email row: `2391:3977`
  - New email input: `2391:3944`, `2391:3946`
  - Password input: `2391:3972`, `2391:3974`
  - Update Email button: `2391:3955`
- Interaction context:
  - Back icon (`2391:3943`) navigates away from Change Email

## Layout and spacing notes

- Frame size: `375 x 842`
- Header:
  - Back icon: `32 x 32` at approximately `(20, 70)`
  - Title starts around `x=61`, `y=69`
- Content column width: `325`
- Vertical placement:
  - Current email row near `y=125`
  - New email input row near `y=162`
  - Password input row near `y=254`
  - Update Email button near `y=376`

## Typography and colors

- Title: Manrope bold, navy (`#122F3A`)
- Field labels/body text: Manrope regular, navy (`#122F3A`)
- Input surface: white with subtle border and shadow
- Primary action button: navy fill (`#122F3A`) with light text

## Button and field styling

- Input container dimensions are `325 x 40` (for both New Email and Password)
- Input radius aligns with shared small radius token
- Update Email button dimensions are approximately `272 x 40`
- Button radius aligns with shared small radius token

## Interaction and behavior notes

- Back navigation is explicit and immediate from header arrow.
- Confirmation and acknowledgement patterns for Change Email/Password should reuse Phase 5.1 alert components and styles already documented in [FIGMA_ALERT_REFERENCES.md](C:/Users/Owner/Coursework/honors-project/unwind/docs/FIGMA_ALERT_REFERENCES.md).

## Exact alert copy from Figma

- Change Email confirmation (`2391:4027`)
  - Title: `Email Change`
  - Message: `To change your email, we'll send a verification link to your new address. You can continue using UnWind while the change is pending. Continue and send the email?`
  - Buttons (left to right): `Yes`, `No`
- Change Email acknowledgement (`2401:933`)
  - Title: `Email Change`
  - Message: `We've sent a verification link to your new email address. Follow the link to complete your email change.`
  - Button: `OK`
- Change Password confirmation (`2391:4088`)
  - Title: `Password Change`
  - Message: `To update your password, a link will be sent to the email associated with your account. Continue and send the email?`
  - Buttons (left to right): `Yes`, `No`
- Change Password acknowledgement (`2391:4060`)
  - Title: `Password Change`
  - Message: `A link to change your password has been sent to the email associated with your account.`
  - Button: `OK`

## Unavailable/uncertain measurements

- Exact text line-height/kerning values are approximated through existing UnWind typography tokens.
- Hidden tab interactions in the frame are unrelated to the Security workflow and were not used.
