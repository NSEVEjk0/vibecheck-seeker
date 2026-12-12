# VibeCheck — Seeker edition

**Know what the copycat costs.**

VibeCheck is a native Android app for Solana traders. Paste a mint or scan a QR code, and it
finds the original pool, scores the clone flood, and shows what buyers of the copy actually lost.

Built for the **Seeker Mobile Apps** track of the CoinGecko × Superteam Long Tail hackathon.

## Features

- **Paste or scan** a Solana mint — camera QR scanning is part of the core flow.
- **Original vs copy verdict** from GeckoTerminal pool history.
- **Vamp Pressure (0–100)** — clone count, launch velocity, the copies' share of volume, and
  the median copy's drawdown.
- **$100-at-peak simulator** and median clone decay.
- **Contract controls** — mint/freeze authority, honeypot flag, top-10 distribution,
  developer holding.
- **Developer link** — detects when the original and its copies share a developer address.
- **Seeker wallet** — connect and verify ownership through Seeker Connect / Mobile Wallet
  Adapter. No trades, no custody.
- **Read-only checks** — no wallet is required to check a token.

## How CoinGecko API is used

The APK never holds a CoinGecko key. It calls the VibeCheck backend (`/api/analyze`), which uses:

- **GeckoTerminal** (CoinGecko's on-chain product) for Solana pools, daily OHLCV, token info,
  developer address, authorities, honeypot status, holder distribution, and the live
  `new_pools` stream.
- **CoinGecko** for category momentum and the canonical coin id.

CoinGecko data is the core of the verdict, not a badge. The app shows the attribution
“Data by CoinGecko API” in the footer. Public endpoints are rate-limited; the backend caches,
falls back to DexScreener for pool data, and degrades honestly instead of guessing.

## How Solana Mobile is used

- Built from the official Solana Mobile Expo template.
- Wallet flow: **Seeker Connect / Mobile Wallet Adapter** via
  `@solana-mobile/seeker-connect-react-native`.
- Users connect, verify (sign-in), and disconnect; the connected address is shown in the app.
- **Camera QR scanning** of mint addresses is a phone-only entry point.
- The wallet is used only for ownership verification. Checking a token is read-only and
  requests no signature.
- The demo was exercised with the Solana Mobile **fake wallet**: the app hands off, the wallet
  shows the `VibeCheck` authorization for the deployed identity URI, and the session is returned
  to the app. Publish the identity domain's association before a production dApp Store listing.

## Run locally

```sh
npm install
npm run android
```

Requires Android Studio / the Android SDK and a Seeker or Android device (or emulator).

## Build the APK

```sh
npm run android:build
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`.
The release build uses the debug keystore, which is installable by sideloading (as required by
the track). Use a production keystore before a store release. On a low-memory machine, add
`--max-workers=4`.

## Download

The installable arm64 APK is attached to the GitHub release:

**[vibecheck-seeker-arm64.apk](https://github.com/NSEVEjk0/vibecheck-seeker/releases/download/v1.0.0/vibecheck-seeker-arm64.apk)**

Sideload it on a Seeker or Android device:

```sh
adb install vibecheck-seeker-arm64.apk
```

The APK is built for `arm64-v8a` (Seeker). A Seeker device is arm64, so this is the installable
artifact for the track.

## Test

```sh
npm test
npx tsc --noEmit
npm run lint:check
```

The unit suite covers mint/QR parsing, request URL construction, and every formatter used by
the result view.

## Screenshots

| Checker | Verdict |
| --- | --- |
| ![Checker](docs/screenshots/home.png) | ![Verdict](docs/screenshots/verdict.png) |

| Vamp Pressure | Controls and wallet |
| --- | --- |
| ![Vamp Pressure](docs/screenshots/vamp-pressure.png) | ![Controls and wallet](docs/screenshots/controls-wallet.png) |

## Design

The app is mobile-first and dark from the ground up: a custom VibeCheck palette, Space Grotesk
for display, Inter for body copy, and IBM Plex Mono for data labels. Results are built around a
circular Vamp Pressure gauge, a clone-flood timeline, a decoded decay chart, and a stat grid that
keeps the numbers legible on a phone. Recent checks, haptic feedback, and a wallet panel that
shows connection state without hiding the read-only nature of the checker.

## Stack

Expo SDK 58 · React Native 0.88 · expo-router · Solana Kit · Wallet UI · Seeker Connect ·
expo-camera · react-native-svg · Space Grotesk / Inter / IBM Plex Mono.

## Data and limits

Signals, not accusations. Copycat labels are derived from public pool age, liquidity, volume,
and flow; they are not a security audit or financial advice. Operator/developer metadata is
self-declared and can be missing or shared by a launchpad. Contract-control fields are
indexer-reported.
