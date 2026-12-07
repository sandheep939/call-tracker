# Task: Replace the bare React Native app with an Expo app

- Checklist ID: CHECKLIST-20261207-expo-mobile-app
- Created: 2026-12-07
- Planning completed: 2026-12-07
- Type: Task
- Source request: Build the mobile app with Expo instead of bare React Native so it can run from a
  tunnelled Expo dev server.
- Related checklists:
  - Origin: [2026-12-07-call-log-native-module.md](2026-12-07-call-log-native-module.md)
- Affected paths: apps/mobile, .mono-stack.json, .claude/skill-triggers.json,
  skills/android-native-module, AGENTS.md
- Status legend: `[ ]` incomplete, `[/]` partial, `[x]` complete

## Change Tier

- Tier: standard
- Disqualifiers: app framework replacement, native module rewrite, new build configuration.

## Planning Record

- [x] Confirm the planning phase was completed before creating this checklist.
  - [x] Read the task request and applicable repository and package guidance.
  - [x] Find rules in the request, schemas, validators, types, existing tests, code, and documentation.
  - [x] Split large work into small items that can each be tested on their own.
  - [x] Define exact cases, implementation steps, dependencies, and risks.
- [x] Confirm this checklist captures the completed plan before implementation begins.

## Context and Scope

- [x] Define the problem: the user wants Expo. Expo Go cannot load custom native code, so the
      call-log module must become a local Expo module used from a development build.
- [x] Record relevant existing behavior: bare React Native app with a codegen TurboModule.
  - [x] Constraints: keep the call-log behavior, contracts, and tests; Android only.
  - [x] Non-goals: background sync, iOS support, changing Maestro flows (they still run in Expo Go).
  - [x] Boundaries: the native module is owned by `apps/mobile/modules/call-log`; feature code by
        `apps/mobile/features/call-log`.

## Implementation Contract

### Feature Boundaries

- Included product behavior: same Call log screen and behavior as before, now an Expo Router route.
- Excluded behavior and non-goals: as above.
- Shared, app-wide, and feature-owned boundaries: unchanged.

### Route-Group Ownership

| Route group | Entry routes | Owning feature                  | App-wide composition |
| ----------- | ------------ | ------------------------------- | -------------------- |
| Call log    | `/call-log`  | `apps/mobile/features/call-log` | `app/_layout.tsx`    |

### User Journey

1. Entry point: Home screen, "Open Call Log".
2. User actions: read the explanation, allow access, choose a SIM.
3. Visible success result: list of calls from the last 7 days.
4. Loading and empty states: spinner; "No calls in the last 7 days."
5. Failure and recovery states: denied, blocked (Open app settings), read failure (Try again), and
   "Not available here" in Expo Go, iOS, or web.

## Test Cases

- [x] TEST-CALLLOG-001 to TEST-CALLLOG-006 carried over unchanged and passing (22 tests in the app).
- [x] Expo autolinking lists the `call-log` module for Android.
- [x] `expo prebuild` generates the expected package id and permissions.
- [x] `expo export --platform android` bundles the app.
- [/] Development build on a device with real call history: not run here (no Android SDK or Expo
  account in this environment).

## Implementation

- [x] Remove the bare app and add `mobile-expo` through the template's project management.
- [x] Align packages with Expo SDK 58 (`expo install --fix`); add `expo-dev-client` and `@expo/ngrok`.
- [x] Local Expo module in Kotlin with the same API and error codes as before.
- [x] Port schema, mapper, tests, service, hook, components, and route.
- [x] App identity, permissions, `eas.json` profiles, scripts (`start:tunnel`, `build:dev:android`),
      ESLint, Vitest alias.
- [x] Update the `android-native-module` skill, triggers, and AGENTS/README docs.

## Verification

- [x] `pnpm --filter mobile lint` (0 errors), `typecheck`, `test:unit`.
- [x] `pnpm skills:check`.
- [/] On-device run of the development build.
