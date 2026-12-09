# Task: Call-log sync from employee phones to the API, scoped per company

- Checklist ID: CHECKLIST-20261207-call-sync-end-to-end
- Created: 2026-12-07
- Planning completed: 2026-12-07
- Type: Task
- Source request: "proceed" with background sync plus the API upload endpoint with tenant isolation.
  User decisions (2026-12-07): model companies with Better Auth organizations; employees sign in on
  the phone with email and password; scope is sync end to end (database, upload API, mobile sign-in,
  background sync); dashboard views come in a later round.
- Related checklists:
  - Origin: [2026-12-07-expo-mobile-app.md](2026-12-07-expo-mobile-app.md)
  - Origin: [2026-12-07-call-log-native-module.md](2026-12-07-call-log-native-module.md)
- Affected paths: packages/auth, packages/db, packages/env, packages/entities, packages/api-client,
  apps/api, apps/mobile, .env.example
- Status legend: `[ ]` incomplete, `[/]` partial, `[x]` complete

## Change Tier

- Tier: large
- Reason: two independently shippable behaviors (a server upload API and a mobile sync client) that
  span several packages, contracts, and route groups.

## Child Checklists

- [x] [Backend: companies, devices, and call-record upload API](2026-12-07-call-sync-backend-upload-api.md)
- [x] [Mobile: employee sign-in and background call sync](2026-12-07-call-sync-mobile-sign-in-and-background-sync.md)

Implement and validate the backend child first; the mobile child depends on its contracts and
endpoints.

## Implementation Contract

### Feature Boundaries

- Included: Better Auth organization plugin (company, member, invitation, active company on the
  session); device registration; idempotent batch upload of call records; encryption of phone numbers
  and contact names at rest; mobile sign-in, company selection, persisted sync cursor, manual and
  background sync; a demo seed script so the proof of concept can be tried without a dashboard.
- Excluded: dashboard views, invitations UI, PostgreSQL row-level security policies (tracked as a
  follow-up; isolation is enforced in the API and repository layer this round), call recordings,
  phone-number country normalisation beyond stripping formatting characters, iOS.

### Route-Group Ownership

| Route group            | Entry routes                      | Owning feature                        | App-wide composition          |
| ---------------------- | --------------------------------- | ------------------------------------- | ----------------------------- |
| Auth (Better Auth)     | `/api/auth/*`                     | `packages/auth`, `apps/api` http/auth | `apps/api/src/app.module.ts`  |
| Devices                | `POST /api/v1/devices`            | `apps/api/src/http/devices`           | `apps/api/src/app.module.ts`  |
| Call records           | `POST /api/v1/call-records/batch` | `apps/api/src/http/call-records`      | `apps/api/src/app.module.ts`  |
| Mobile sign-in         | `/sign-in`                        | `apps/mobile/features/auth`           | `apps/mobile/app/_layout.tsx` |
| Mobile call log + sync | `/call-log`                       | `apps/mobile/features/call-sync`      | `apps/mobile/app/_layout.tsx` |

### User Journey

1. An owner account, a company, and an employee membership exist (demo seed script).
2. The employee opens the app, signs in, and the app selects their company.
3. The employee grants call-log access on the Call log screen and chooses which SIM to track.
4. The app registers the phone and uploads new calls in batches; the screen shows the result.
5. Every 15 minutes or more (Android decides), a background task repeats step 4.
6. Failure states: wrong password, no company, permission missing, offline or server error (cursor
   stays, retried next run), session expired (sign-in again).

### Complete Test Matrix

See each child checklist; every reachable path maps to a test ID there or to an explicit limitation.

### Unresolved Conflicts

- None blocking. `packages/db/AGENTS.md` keeps `src/` connection-only "unless adapting the template
  into a real project"; this task adapts it, so production call-tracking tables go in
  `src/call-tracking-schema.ts` next to the existing production auth schema.

## Verification

- [x] Backend child complete and validated.
- [/] Mobile child complete and validated. Automated checks pass; the manual device checks in the child checklist still need a phone or emulator.
- [ ] Repository pre-commit checks pass on the combined change.
