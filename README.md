# VibeCheck — Seeker edition

**See how much the copies have taken.**

VibeCheck is a native Android app for Solana traders. Paste a mint or scan a QR code, and it
finds the original pool, shows what share of volume and liquidity the copies hold, and how far
the typical copy has fallen from its highest price.

Built for the **Seeker Mobile Apps** track of the CoinGecko × Superteam Long Tail hackathon.

## Built during the Long Tail window

This is new work built Dec 1–15, 2026: the native Expo app, camera QR scanning, the Seeker
Connect wallet flow, the result views, and the mobile backend endpoint. The VibeCheck backend was
extended in the same window to serve the mobile client; its public repo is
[github.com/NSEVEjk0/vibecheck](https://github.com/NSEVEjk0/vibecheck).

## Features

- **Paste or scan** a Solana mint — camera QR scanning is part of the core flow.
- **Original vs copy verdict** from GeckoTerminal pool history.
- **Copy Pressure (0–100)** — copy count, how fast copies appeared, the copies' share of
  volume, and how far the typical copy has fallen from its highest price.
- **$100-at-high example** and the typical copy's price change.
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

CoinGecko data is the core of the verdict, not a badge. The app shows **Data powered by
CoinGecko** with the CoinGecko logo linking to [coingecko.com](https://www.coingecko.com), and
**On-chain data powered by GeckoTerminal** with the GeckoTerminal logo linking to
[geckoterminal.com](https://www.geckoterminal.com). The backend uses CoinGecko's Pro API and
Onchain endpoints; the key stays server-side. The backend caches, falls back to DexScreener for
pool data, and degrades honestly instead of guessing.

## How Solana Mobile is used

- Built from the official Solana Mobile Expo template.
- Wallet flow: **Seeker Connect / Mobile Wallet Adapter** via
  `@solana-mobile/seeker-connect-react-native`.
- Users connect, verify (sign-in), and disconnect; the connected address is shown in the app.
- **Camera QR scanning** of mint addresses is a phone-only entry point.
- The wallet is used only for ownership verification. Checking a token is read-only and
  requests no signature.
- The demo was exercised with the Solana Mobile **fake wallet**: the app hands off, the wallet
  shows the `VibeCheck` authorization, and the signed result returns to the app. The identity
  domain publishes `/.well-known/assetlinks.json` for the installed package. A debug-signed build
  may still show the fake wallet's verification warning; authorization and signing complete
  normally. Use a production keystore and re-publish the association before a dApp Store listing.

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
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`.
The release build uses the debug keystore, which is installable by sideloading (as required by
the track). Use a production keystore before a store release. On a low-memory machine, add
`--max-workers=4`.

## Download

**Download page:** https://vibecheck-seeker-site.vercel.app

The installable APK and the 1:48 demo (including the fake-wallet sign handoff) are attached to
the GitHub release:

**[vibecheck-seeker.apk](https://github.com/NSEVEjk0/vibecheck-seeker/releases/download/v1.0.1/vibecheck-seeker.apk)**
· **[vibecheck-seeker-demo.mp4](https://github.com/NSEVEjk0/vibecheck-seeker/releases/download/v1.0.1/vibecheck-seeker-demo.mp4)**

Sideload it on a Seeker or Android device:

```sh
adb install vibecheck-seeker.apk
```

The APK includes `arm64-v8a` (Seeker) and `x86_64` (emulator), so the same artifact runs on the
device and in the test environment.

## Test

```sh
npm test
npx tsc --noEmit
npm run lint:check
```

The unit suite covers mint/QR parsing, request URL construction, and every formatter used by
the result view.

## Screenshots

| Checker                               | Verdict                                  |
| ------------------------------------- | ---------------------------------------- |
| ![Checker](docs/screenshots/home.png) | ![Verdict](docs/screenshots/verdict.png) |

| Copy Pressure                                        | Controls and wallet                                          |
| ---------------------------------------------------- | ------------------------------------------------------------ |
| ![Copy Pressure](docs/screenshots/copy-pressure.png) | ![Controls and wallet](docs/screenshots/controls-wallet.png) |

## Design

The app is mobile-first and dark from the ground up: a custom VibeCheck palette, Space Grotesk
for display, Inter for body copy, and IBM Plex Mono for data labels. Results are built around a
circular Copy Pressure gauge, a copy timeline, a copy price chart, and a stat grid that keeps
the numbers legible on a phone. Recent checks, haptic feedback, and a wallet panel that
shows connection state without hiding the read-only nature of the checker.

## Stack

Expo SDK 58 · React Native 0.88 · expo-router · Solana Kit · Wallet UI · Seeker Connect ·
expo-camera · react-native-svg · Space Grotesk / Inter / IBM Plex Mono.

## Data and limits

Signals, not accusations. Original/copy labels are derived from public pool age, liquidity,
volume, and flow; they are not a security audit or financial advice. Operator/developer metadata is
self-declared and can be missing or shared by a launchpad. Contract-control fields are
indexer-reported.
