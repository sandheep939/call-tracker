# mobile

Call Tracker employee app, built with Expo (SDK 58, Expo Router). It reads the Android call log through
a local Expo module (`modules/call-log`) and shares contracts, API client, and query hooks with the
other apps through the `@call-tracker/*` packages.

## Why a development build, not Expo Go

Expo Go only contains Expo's own native code, so it cannot load the `CallLog` module. Install the
app's **development build** on the phone once; after that, `start:tunnel` gives a link the build opens,
and JavaScript changes reload live. Rebuild only when native code, permissions, or native
dependencies change.

## 1. Install the development build on an Android phone

Either build in the cloud (no Android SDK needed):

```sh
pnpm dlx eas-cli login
pnpm dlx eas-cli init            # once: links the app to your Expo account
pnpm --filter mobile build:dev:android
```

EAS prints a link and QR code to download the `.apk`. Or build locally with the Android SDK and a
USB-connected phone:

```sh
pnpm --filter mobile android     # runs expo prebuild + gradle, installs on the device
```

## 2. Start the dev server with a tunnel

On your laptop or a remote server (Node 20+):

```sh
pnpm install
pnpm --filter mobile start:tunnel
```

Scan the QR code with the phone (or open the `calltracker://` / `exp+call-tracker://` link). The
tunnel uses ngrok through `@expo/ngrok`; the machine needs outbound internet access, and the process
must keep running.

## Try sign-in and sync

1. Start PostgreSQL and the API, and apply the production migration
   (`pnpm --filter @call-tracker/db db:migrate:auth`).
2. Create a demo company with an owner and an employee:
   `pnpm --filter api seed:demo -- --owner-email owner@example.test --owner-password '…'
--employee-email employee@example.test --employee-password '…'`
3. Sign in on the phone as the employee, open Call log, allow access, choose the work SIM, and tap
   Sync now.

## API URL

`EXPO_PUBLIC_API_BASE_URL` must be reachable **from the phone**. `localhost` only works in an
emulator on the same machine. Use the server's LAN address, a deployed API, or a second tunnel to the
API, over HTTPS outside local development. Copy `.env.example` to `.env.local` to set it.

## Checks

```sh
pnpm --filter mobile lint
pnpm --filter mobile typecheck
pnpm --filter mobile test:unit
```
