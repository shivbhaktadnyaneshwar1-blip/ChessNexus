# Chess (React Native / Expo)

Cross-platform chess app for **Android**, **iOS**, and **web** (optional), built with **Expo** and **React Native**. Same rules engine as before (`chess.js`): two-player local, vs computer, undo, promotion, PGN copy.

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- **Android**: [Android Studio](https://developer.android.com/studio) emulator or a device with [Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent)
- **iOS** (Mac): Xcode simulator or Expo Go on iPhone

## Run

```bash
cd chess-game
npm install
npm start
```

Then:

| Command | What it does |
|--------|----------------|
| `npm run android` | Open on Android emulator / device |
| `npm run ios` | Open on iOS simulator (macOS only) |
| `npm run web` | Browser (Expo web) |

With `npm start`, scan the QR code in **Expo Go** on your phone to run the app without a full native build.

## Production Android APK / AAB

Use [EAS Build](https://docs.expo.dev/build/setup/) (Expo account):

```bash
npx eas-cli build --platform android
```

## Project layout

- `App.tsx` — entry UI shell
- `src/hooks/useChessGame.ts` — game state, undo, computer
- `src/components/` — board and screens (React Native)
- `src/chess/` — engine helpers

## Stack

- Expo ~58, React Native 0.88, React 19
- chess.js, expo-clipboard