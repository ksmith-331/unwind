# UnWind: The All-In-One Crafting App

The purpose of UnWind is to allow users of multiple experiences and backgrounds the ability to streamline their pattern discovery, tracking, and completion process by removing tedious aspects of pattern management. UnWind would contain support for several different kinds of project types based on traditional weaving artforms, including friendship bracelets, crocheting, knitting, cross-stitching, embroidery, and more. Additionally, users can create and track their materials through inventory items, keep track of how many projects they've made through various statistics. This app is also meant to build community among traditional crafters, as they can find patterns and tutorials made by others, as well as create their own.  

The app is built with React Native, Expo, TypeScript, and Expo Router.

## Development status

Currently Implemented:

- Core application UI implemented based on Figma designs, including navigation, authentication, account management, content browsing, and detail overlays.
- Authentication/session management (sign up/in/out, email verification, password reset/change)
- Profile setup and profile/account settings flows
- Project and tutorial informational overlays
- Project and tutorial searching and saving
- Project and tutorial tracking state handling and history
- Handling and visibility of personal patterns, tutorials, and inventory items
- Reviews with optional review images (storage-backed)
- Inventory CRUD with image upload/replace/delete
- Saved/Progress/History transactional state updates
- Account deletion with password verification, single-use confirmation proof, and anonymized public retention
- Projects, Discover, and Profile navigation with auth-aware route protection

Next Implementation Steps:

- Pattern and Tutorial authoring/editing/publishing flows
- Full creator-side lifecycle controls for new content
- Additional creation UX and moderation workflows

For detailed architecture, security, and lifecycle behavior, see [ENGINEERING.md](docs/ENGINEERING.md).

---

## Development setup (Expo development build)

> This project uses native modules and should be tested with a **development build**, not Expo Go as the primary environment.

### Prerequisites

- Node.js + npm
- Android Studio emulator or physical Android device (and/or Xcode for iOS)
- Expo tooling via `npx` (no global `expo-cli` required)

### First-time setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create local env file:

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Configure your Supabase environment

   UnWind currently uses a private development Supabase project. Contributors with authorized access can obtain the required configuration from the project administrator.

   Alternatively, developers can configure their own Supabase project using the migrations and configuration included in this repository.

   Add the following variables to `.env.local`:

   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `EXPO_PUBLIC_SUPABASE_PROFILE_AVATAR_BUCKET` (optional)

   A separate Supabase project must have the required database migrations, Storage buckets, policies, and Edge Functions configured before all application features will work.

4. Build/install development client (first run, or after native dependency/plugin changes):

   ```bash
   npx expo run:android
   ```

   For iOS:

   ```bash
   npx expo run:ios
   ```

### Start Metro for the development build

```bash
npx expo start --dev-client
```

Then open UnWind in the installed development client on device/emulator.

### Reconnect / stale bundle troubleshooting

- Restart Metro:

  ```bash
  npx expo start --dev-client
  ```

- Clear Metro cache:

  ```bash
  npx expo start --dev-client --clear
  ```

- If native changes were introduced, rebuild client:

  ```bash
  npx expo run:android
  ```

---

## Supabase environment and security

UnWind currently targets **UnWind-Dev** for development.

Only publishable/public Expo variables belong in `.env.local` (`EXPO_PUBLIC_*`).  
Never place service-role keys, database passwords, JWT secrets, or other sensitive server credentials in Expo config, source code, or committed env files.

---

## Validation commands

Run these before merge/deploy decisions:

```bash
npx vitest run
npx supabase test db
npx supabase db lint --schema public
npx tsc --noEmit
npx expo lint
```

---

## Current limitations

- Pattern and Tutorial creation, editing, and publishing are still under development.
- Some advanced creator and moderation functionality is not yet implemented.
- Development and testing currently prioritize Android; web support is limited.
