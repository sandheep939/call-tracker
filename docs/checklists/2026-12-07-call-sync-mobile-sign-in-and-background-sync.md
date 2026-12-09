# Task: Mobile employee sign-in and background call sync

- Checklist ID: CHECKLIST-20261207-call-sync-mobile-sign-in-and-background-sync
- Created: 2026-12-07
- Planning completed: 2026-12-07
- Type: Task
- Parent: [2026-12-07-call-sync-end-to-end.md](2026-12-07-call-sync-end-to-end.md)
- Related checklists:
  - Origin: [2026-12-07-call-sync-end-to-end.md](2026-12-07-call-sync-end-to-end.md)
  - Depends on: [2026-12-07-call-sync-backend-upload-api.md](2026-12-07-call-sync-backend-upload-api.md)
- Affected paths: apps/mobile, packages/api-client/src
- Status legend: `[ ]` incomplete, `[/]` partial, `[x]` complete

## Change Tier

- Tier: standard (child of a large task)
- Disqualifiers: new route, sign-in, background job, new API client calls.

## Rule Sources

- Parent checklist user journey and user decisions.
- Backend child contracts (`@call-tracker/entities` call-records and devices).
- `skills/offline-sync`: cursor advances only after the server confirms; bounded batches; background
  work through the OS scheduler.
- `skills/pii-data-handling`: track only the chosen SIM; never log numbers.
- `skills/authentication-rbac`: the app gates screens for convenience; the API is the boundary.
- `skills/contract-validation`: the mobile app uses the shared call-record contract instead of its
  own copy.

## Small Task Breakdown

- [x] M1. Contracts: replace the mobile-local `callTypeSchema` and `callRecordSchema` with the shared
      entities contract (`callRecordUploadSchema`), keeping mobile tests green.
- [x] M2. API client: `devicesApi.register` and `callRecordsApi.uploadBatch` in
      `@call-tracker/api-client`, parsing responses with the shared schemas.
- [x] M3. Auth client: `lib/auth-client.ts` using `createExpoAuthClient` with Expo SecureStore,
      scheme `calltracker`, and the organization client plugin.
- [x] M4. Sign-in
  - [x] M4a. `features/auth/sign-in.schema.ts`: email required and valid; password 8 to 128 characters.
  - [x] M4b. `features/auth/company-choice.ts`: no companies gives `no-company`; one gives that
        company; several gives `choose`.
  - [x] M4c. `app/sign-in.tsx` screen with errors for wrong password and network failure.
  - [x] M4d. Call log screen redirects to sign-in when there is no session.
- [x] M5. Sync engine
  - [x] M5a. `features/call-sync/run-call-sync.ts`: pure orchestration with injected read, upload,
        and cursor store; advances the cursor only after each successful upload; stops on the first
        failure; stops after a maximum number of batches.
  - [x] M5b. `features/call-sync/call-sync.storage.ts`: SecureStore keys per company and device for
        the cursor, the device id, the installation id, and the tracked SIM.
  - [x] M5c. `features/call-sync/call-sync.service.ts`: wires the native reader, device
        registration, and the API client with the session cookie.
- [x] M6. Background task: `features/call-sync/background-task.ts` defines and registers an
      `expo-background-task` task (minimum interval 15 minutes) after sign-in.
- [x] M7. Call log screen: "Sync now" button, last result, and the SIM picker now saves the tracked
      SIM used by sync.
- [x] M8. App config: `expo-secure-store` and `expo-background-task` plugins; packages installed with
      `expo install`.

## Implementation Contract

### Feature Boundaries

- Included: M1 to M8.
- Excluded: sign-up and invitations in the app (accounts come from the seed script for now), iOS,
  sync of call recordings.

### Route-Group Ownership

| Route group | Entry routes | Owning feature                   | App-wide composition          |
| ----------- | ------------ | -------------------------------- | ----------------------------- |
| Sign-in     | `/sign-in`   | `apps/mobile/features/auth`      | `apps/mobile/app/_layout.tsx` |
| Call log    | `/call-log`  | `apps/mobile/features/call-sync` | `apps/mobile/app/_layout.tsx` |

### User Journey

1. Signed out: opening Call log goes to Sign in.
2. Sign in succeeds; one company is selected automatically; several shows a choice; none shows
   "not a member of any company yet".
3. Call log shows the permission prompt, SIM choice, and a Sync now button.
4. Sync uploads batches and shows "Uploaded N new calls" or the error; background sync repeats it.

### Complete Test Matrix

| Path                                          | Test IDs or limitation                                                                                     |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Sync with nothing new / one batch / several   | TEST-SYNCMOB-001, 002, 004                                                                                 |
| Upload failure / read failure                 | TEST-SYNCMOB-003, 006                                                                                      |
| Batch cap reached                             | TEST-SYNCMOB-005                                                                                           |
| Tracked SIM passed to the reader              | TEST-SYNCMOB-007                                                                                           |
| Storage keys per company and device           | TEST-SYNCMOB-008                                                                                           |
| API client success and malformed response     | TEST-SYNCMOB-009, 010                                                                                      |
| Sign-in form rules                            | TEST-SYNCMOB-011, 012, 013                                                                                 |
| Company choice                                | TEST-SYNCMOB-014, 015, 016                                                                                 |
| Contract filter; dropped-only batch; messages | TEST-SYNCMOB-017, 018, 019, 020                                                                            |
| Screens, redirect, background scheduling      | Limitation: needs a device or emulator; checked by `expo export`, typecheck, and a manual run listed below |

### Unresolved Conflicts

- None.

## Exact Test Cases

Unless stated, test place is a Vitest file beside the unit under test in `apps/mobile/features`;
planned command `pnpm --filter mobile test:unit`; expected result before the code change: fails
because the module does not exist.

- [x] TEST-SYNCMOB-001
  - Small task: M5a. Source: offline-sync. Test place: `features/call-sync/run-call-sync.test.ts`.
  - Starting state: stored cursor 1000. Exact input or fixture: reader returns 0 records, hasMore false.
  - Interaction steps: run sync. Main behavior: nothing new.
  - Expected result: status `complete`, uploaded 0. Must change: nothing.
  - Must not happen: an upload call or a cursor write.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-002
  - Small task: M5a. Source: offline-sync. Test place: same file.
  - Starting state: cursor 1000. Exact input or fixture: reader returns 2 records, cursor 3000, hasMore false; upload returns accepted 2.
  - Interaction steps: run sync. Main behavior: single batch.
  - Expected result: status `complete`, uploaded 2. Must change: cursor saved as 3000 after upload.
  - Must not happen: cursor saved before upload resolves.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-003
  - Small task: M5a. Source: offline-sync. Test place: same file.
  - Starting state: cursor 1000. Exact input or fixture: reader returns 2 records; upload rejects with a network error.
  - Interaction steps: run sync. Main behavior: upload failure.
  - Expected result: status `failed`, reason `upload`. Must change: nothing.
  - Must not happen: cursor write; a second read.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-004
  - Small task: M5a. Source: offline-sync. Test place: same file.
  - Starting state: cursor 0. Exact input or fixture: three batches, first two hasMore true, cursors 10, 20, 30.
  - Interaction steps: run sync with max 5 batches. Main behavior: loops until done.
  - Expected result: 3 uploads, status `complete`. Must change: cursor saved 10, 20, 30 in order.
  - Must not happen: a fourth read.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-005
  - Small task: M5a. Source: background work must be bounded. Test place: same file.
  - Starting state: cursor 0. Exact input or fixture: reader always returns hasMore true.
  - Interaction steps: run sync with max 2 batches. Main behavior: batch cap.
  - Expected result: 2 uploads, status `more-pending`. Must change: cursor saved twice.
  - Must not happen: a third read.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-006
  - Small task: M5a. Source: permission can be revoked. Test place: same file.
  - Starting state: cursor 0. Exact input or fixture: reader throws a permission error.
  - Interaction steps: run sync. Main behavior: read failure.
  - Expected result: status `failed`, reason `read`. Must change: nothing.
  - Must not happen: an upload call or cursor write.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-007
  - Small task: M5a. Source: pii-data-handling (chosen SIM only). Test place: same file.
  - Starting state: tracked SIM 2. Exact input or fixture: reader records its arguments.
  - Interaction steps: run sync. Main behavior: SIM filter passed through.
  - Expected result: reader called with `simSubscriptionId: 2`. Must change: none.
  - Must not happen: a read for all SIMs.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-008
  - Small task: M5b. Source: multi-tenant-isolation (device-side keys). Test place: `features/call-sync/call-sync.keys.test.ts`.
  - Starting state: none. Exact input or fixture: company `org_a` and `org_b`, device `d1`.
  - Interaction steps: build cursor keys. Main behavior: keys separated per company and device.
  - Expected result: different keys; each matches SecureStore's allowed characters `[A-Za-z0-9._-]`.
  - Must change: none. Must not happen: shared keys.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-009
  - Small task: M2. Source: backend contract. Test place: `packages/api-client` test or `apps/mobile/features/call-sync/call-sync.api.test.ts` with an Axios adapter stub.
  - Starting state: stub returns `{ accepted: 2, duplicates: 0 }`. Exact input or fixture: device `d1`, two records, cookie header `better-auth.session_token=abc`.
  - Interaction steps: call `uploadBatch`. Main behavior: request shape.
  - Expected result: POST `/api/v1/call-records/batch` with the cookie header and body; resolves to the parsed response.
  - Must change: none. Must not happen: other URLs.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (`callSyncApi` not exported). Passing rerun: passed.
- [x] TEST-SYNCMOB-010
  - Small task: M2. Source: contract-validation. Test place: same as 009.
  - Starting state: stub returns `{ accepted: "two" }`. Exact input or fixture: same request.
  - Interaction steps: call `uploadBatch`. Main behavior: response validation.
  - Expected result: rejects with a validation error. Must change: none.
  - Must not happen: resolving with the malformed value.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (`callSyncApi` not exported). Passing rerun: passed.
- [x] TEST-SYNCMOB-011
  - Small task: M4a. Source: server email rule. Test place: `features/auth/sign-in.schema.test.ts`.
  - Starting state: none. Exact input or fixture: email `""`, password `correct-horse-1`.
  - Interaction steps: parse. Main behavior: email required. Expected result: error on `email`.
  - Must change: none. Must not happen: success.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-012
  - Small task: M4a. Source: server password rule (8 to 128). Test place: same file.
  - Starting state: none. Exact input or fixture: password of 7 characters, then 8 characters.
  - Interaction steps: parse each. Main behavior: minimum length boundary.
  - Expected result: 7 fails on `password`; 8 passes. Must change: none. Must not happen: 7 passing.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-013
  - Small task: M4a. Source: email format. Test place: same file.
  - Starting state: none. Exact input or fixture: email `alice@`, and `  alice@example.test  `.
  - Interaction steps: parse each. Main behavior: format and trimming.
  - Expected result: `alice@` fails; the padded value passes and is trimmed. Must change: none.
  - Must not happen: an untrimmed email sent to the server.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-014
  - Small task: M4b. Source: user journey step 2. Test place: `features/auth/company-choice.test.ts`.
  - Starting state: none. Exact input or fixture: `[]`. Interaction steps: decide.
  - Main behavior: no company. Expected result: `{ kind: "no-company" }`.
  - Must change: none. Must not happen: picking a company.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-015
  - Small task: M4b. Source: user journey step 2. Test place: same file.
  - Starting state: none. Exact input or fixture: `[{ id: "org_a", name: "A" }]`.
  - Interaction steps: decide. Main behavior: single company.
  - Expected result: `{ kind: "auto", organizationId: "org_a" }`. Must change: none.
  - Must not happen: asking the user. Planned command: shared.
  - Expected result before the code change: shared. First observed run: failed (module missing). Passing rerun: passed.
- [x] TEST-SYNCMOB-016
  - Small task: M4b. Source: user journey step 2. Test place: same file.
  - Starting state: none. Exact input or fixture: two companies.
  - Interaction steps: decide. Main behavior: several companies.
  - Expected result: `{ kind: "choose", options: [...] }` in the given order. Must change: none.
  - Must not happen: auto-selecting. Planned command: shared.
  - Expected result before the code change: shared. First observed run: failed (module missing). Passing rerun: passed.

- [x] TEST-SYNCMOB-017
  - Small task: M1, M5c. Source: contract limits (phone 32, name 200); one bad record would make the
    server reject every retry of its batch. Test place: `features/call-log/call-log.mapper.test.ts`.
  - Starting state: none. Exact input or fixture: a valid record, one with a 33-digit number, one with
    a 201-character name. Interaction steps: `partitionUploadable`.
  - Main behavior: drop records the contract rejects. Expected result: only the valid record kept;
    `rejectedCount` 2. Must change: none. Must not happen: the bad records uploaded.
  - Planned command: shared. Expected result before the code change: fails (function missing).
  - First observed run: failed as expected. Passing rerun: passed.
- [x] TEST-SYNCMOB-018
  - Small task: M5a. Source: discovered with 017; a fully dropped batch returned no records, so the
    loop stopped and would re-read the same calls forever. Test place: `run-call-sync.test.ts`.
  - Starting state: cursor 1000. Exact input or fixture: first batch no records, cursor 2000, hasMore;
    second batch one record, cursor 3000. Interaction steps: run sync.
  - Main behavior: move past dropped calls. Expected result: `read, save:2000, read, upload,
save:3000`, status `complete`. Must change: cursor 2000 then 3000. Must not happen: stopping at 1000.
  - Planned command: shared. Expected result before the code change: fails (stops after first read).
  - First observed run: failed as expected. Passing rerun: passed. The run limit now counts reads,
    so dropped-only batches cannot bypass it.
- [x] TEST-SYNCMOB-019
  - Small task: M7. Source: user journey step 4 messages. Test place: `sync-outcome-message.test.ts`.
  - Exact input or fixture: six outcomes (none, one, several, more pending, upload failure, signed out).
  - Main behavior: plain-language message per outcome. Expected result: the exact strings in the test.
  - Starting state, Interaction steps, Must change, Must not happen: not applicable (pure function).
  - Planned command: shared. Expected result before the code change: not run first; written with the
    implementation. First observed run: passed. Passing rerun: passed.
- [x] TEST-SYNCMOB-020
  - Small task: M4c. Source: authentication-rbac (safe errors). Test place: `sign-in-error.test.ts`.
  - Exact input or fixture: `{ status: 401 }`, `{ code: "INVALID_EMAIL_OR_PASSWORD" }`, `{ status: 0 }`, `null`.
  - Main behavior: error message mapping. Expected result: "Wrong email or password." for the first
    two; the connection message otherwise. Must not happen: saying whether the email exists.
  - Starting state, Interaction steps, Must change: not applicable (pure function).
  - Planned command: shared. Expected result before the code change: not run first; written with the
    implementation. First observed run: passed. Passing rerun: passed.

## Manual Checks (need a device; not runnable here)

- [ ] Sign in with the seeded employee, grant permission, Sync now uploads calls (verify rows in the
      database).
- [ ] Turn off the network, Sync now shows an error, turn it on, Sync now succeeds without duplicates.
- [ ] Background task appears in `expo-background-task` debug trigger and uploads.

## Verification

- [x] `pnpm --filter mobile test:unit` (48 passed), `lint` (0 errors; 4 warnings, all in template
      reference files), `typecheck`
- [x] `EXPO_OFFLINE=1 npx expo export --platform android` in `apps/mobile` (bundle built, 5.4 MB)
- [x] `expo prebuild --platform android`: manifest has both call-log permissions and the
      `calltracker` scheme; generated `android/` deleted afterwards
- [x] `pnpm --filter @call-tracker/api-client build`, `typecheck`, `lint`; its new calls are covered by
      TEST-SYNCMOB-009 and 010

## Validation Notes

- `ServiceOptions` in `@call-tracker/api-client` gained an optional Axios `adapter` (used by the tests;
  also usable for a fetch-based adapter later).
- Better Auth's Expo client returns the session cookie asynchronously (`await authClient.getCookie()`).
- The Call log screen body moved to `features/call-log/components/call-log-content.tsx`; the route now
  only gates on sign-in and passes the per-company SIM preference.
- The SIM picker now saves the tracked SIM per company; sync reads only that SIM (all SIMs when none
  is chosen).
- First sync uploads the last 30 days; later syncs continue from the saved cursor.
- Known limitations: a device id deleted on the server (404) is not re-registered automatically; an
  expired session shows "Sign in again" but does not navigate there from the background task.
