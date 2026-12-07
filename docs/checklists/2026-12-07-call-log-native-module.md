# Task: Project setup, Android call-log native module, and project skills

- Checklist ID: CHECKLIST-20261207-call-log-native-module
- Created: 2026-12-07
- Planning completed: 2026-12-07
- Type: Task
- Source request: Initialize the Call Tracker monorepo, fix setup lint/build issues, add an Android
  call-log TurboModule, and add project-specific agent skills.
- Related checklists:
  - Origin: None
- Affected paths: apps/api, apps/mobile, skills, .agents/skills, .claude/skills, .opencode/skills,
  .claude/skill-triggers.json, AGENTS.md
- Status legend: `[ ]` incomplete, `[/]` partial, `[x]` complete

## Change Tier

- Tier: standard
- Disqualifiers: new native module boundary, new screen and route, new runtime contracts.

## Planning Record

- [x] Confirm the planning phase was completed before creating this checklist.
  - [x] Read the task request and applicable repository and package guidance.
  - [x] Find rules in the request, schemas, validators, types, existing tests, code, and documentation.
  - [x] Split large work into small items that can each be tested on their own.
  - [x] Define exact cases, implementation steps, dependencies, and risks.
- [x] Confirm this checklist captures the completed plan before implementation begins.

## Context and Scope

- [x] Define the problem: employees' Android phones must expose call history and SIM details to the
      app so calls can later be synced to the API for the manager dashboard.
- [x] Record relevant existing behavior: generated apps did not build or lint cleanly (API generated as
      ES modules; mobile ESLint 8 with an ESLint 9 preset; mobile Vitest missing the `@/` alias).
  - [x] Constraints: Android only; read-only access; no audio recording; no phone numbers in logs;
        restricted Google Play permission.
  - [x] Non-goals: background sync, upload endpoint, database tables, dashboard views.
  - [x] Boundaries: native module is feature-owned by `apps/mobile/src/features/call-log`.

## Implementation Contract

### Feature Boundaries

- Included product behavior: request call-log and phone-state permissions with an explanation, list
  active SIMs, filter by SIM, and show calls from the last 7 days.
- Excluded behavior and non-goals: syncing, uploading, recording, iOS support.
- Shared, app-wide, and feature-owned boundaries: contracts stay feature-local until the sync API is
  built; then the upload contract moves to `packages/entities`.

### Route-Group Ownership

| Route group | Entry routes | Owning feature          | App-wide composition |
| ----------- | ------------ | ----------------------- | -------------------- |
| Call log    | `CallLog`    | `src/features/call-log` | `src/app.tsx` stack  |

### User Journey

1. Entry point: Home screen, "Open Call Log".
2. User actions: read the explanation, tap "Allow access", grant both permissions, choose a SIM.
3. Visible success result: list of calls with name or number, type, time, and duration.
4. Loading and empty states: spinner while reading; "No calls in the last 7 days."
5. Failure and recovery states: denied keeps the explanation and button; "don't ask again" shows
   "Open app settings"; read failure shows "Try again"; non-Android shows "Android only".

## Test Cases

- [x] TEST-CALLLOG-001 maps every Android call type and unknown values.
- [x] TEST-CALLLOG-002 keeps valid native rows and counts malformed rows.
- [x] TEST-CALLLOG-003 matches SIMs by phone account id with the subscription-id fallback.
- [x] TEST-CALLLOG-004 builds a record that satisfies `callRecordSchema`.
- [x] TEST-CALLLOG-005 cursor never moves backwards and re-reads tied rows after a full batch.
- [x] TEST-CALLLOG-006 query schema rejects negative, zero, oversized, and non-integer values.
- [/] Device test on Android with two SIMs: grant, deny, and "don't ask again" paths. Not run in this
  environment (no Android SDK); must be run before release.

## Implementation

- [x] API: switch the generated NestJS app to CommonJS and add the `#reference/*` import map.
- [x] Mobile: move to ESLint 9 flat config with `@eslint/compat`; remove an unused import.
- [x] Mobile: add the Vitest `@/` alias, `test:unit` and `typecheck` scripts, and keep Jest off Vitest
      files.
- [x] Mobile: codegen spec, Kotlin `CallLogModule` and `CallLogPackage`, manifest permissions,
      package registration.
- [x] Mobile: zod schemas, pure mapper, service, hook, SIM picker, call row, and screen.
- [x] Skills: add NestJS agent skills and eight project skills; register path triggers; document them
      in `AGENTS.md`.

## Verification

- [x] `pnpm --filter mobile test:unit` (22 passed), `lint` (0 errors), `typecheck`.
- [x] `pnpm --filter api build` and `test:unit`.
- [x] Codegen generated `NativeCallLogSpec` with the methods the Kotlin module overrides.
- [x] `pnpm skills:check` and `pnpm skills:test`.
- [/] Android Gradle build and on-device run (requires Android SDK).
