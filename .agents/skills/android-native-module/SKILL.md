---
name: android-native-module
description: "Use when creating, changing, reviewing, or debugging Android-native code in the React Native app: TurboModule codegen specs, Kotlin modules and packages, AndroidManifest permissions, runtime permission flows, SubscriptionManager or TelecomManager SIM handling, ContentResolver queries such as the call log, foreground services, and WorkManager background jobs. Keeps the native boundary typed, validated, privacy-safe, and compatible with the New Architecture."
---

# Android Native Module

The mobile app reads device data (call log, SIM cards) through app-local TurboModules. Native code is
the hardest layer to test, so keep it thin and push logic into pure, unit-tested TypeScript.

## Layout

- Codegen spec: `apps/mobile/src/features/<feature>/native/Native<Name>.ts`. The file must only
  import from `react-native`; codegen parses it. Use `TurboModuleRegistry.get` (not `getEnforcing`)
  so iOS and tests load without the module.
- Codegen config lives in `apps/mobile/package.json` under `codegenConfig`. Generated Java specs land
  in `com.facebook.fbreact.specs`; Kotlin modules extend `Native<Name>Spec`.
- Kotlin: `apps/mobile/android/app/src/main/java/com/mobile/<feature>/` with one `*Module.kt` and one
  `*Package.kt` (`BaseReactPackage`, `isTurboModule = true`). Register the package in
  `MainApplication.kt`; app-local modules are not autolinked.
- TypeScript around the spec: `*.schema.ts` (zod contracts), `*.mapper.ts` (pure mapping, tested with
  Vitest), `*.service.ts` (the only file that calls the native module), `use-*.ts` hooks for UI.

## Rules

- Treat every value from native as untrusted: parse rows one by one with zod, drop malformed rows,
  and report only counts.
- Bind query values with `?` placeholders in `ContentResolver.query`; never concatenate selection
  strings.
- Check permissions in Kotlin before every access and reject with stable codes (`E_PERMISSION`,
  `E_INVALID_QUERY`, `E_QUERY`). Never put phone numbers, names, or raw rows in error messages or logs.
- Clamp limits on both sides of the boundary and keep query results paged with a cursor.
- Guard API-level differences with `Build.VERSION.SDK_INT` and document the fallback in TypeScript.
- Long-running or periodic work (sync) runs in WorkManager or a typed foreground service
  (`dataSync`), never in a JS timer. Declare the service type and permission in the manifest.
- Every new manifest permission needs an entry in the `play-policy-compliance` review.

## Verification

- Regenerate specs and compare Kotlin signatures:
  `node node_modules/react-native/scripts/generate-codegen-artifacts.js -p apps/mobile -t android -o /tmp/codegen`.
- Run `pnpm --filter mobile test:unit`, lint, and `tsc --noEmit`.
- Build with `pnpm --filter mobile android` on a device or emulator with real call history and two
  SIMs where possible; test grant, deny, and "don't ask again" paths.
