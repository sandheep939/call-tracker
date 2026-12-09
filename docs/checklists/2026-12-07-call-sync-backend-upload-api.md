# Task: Backend for call sync: companies, devices, and call-record upload API

- Checklist ID: CHECKLIST-20261207-call-sync-backend-upload-api
- Created: 2026-12-07
- Planning completed: 2026-12-07
- Type: Task
- Parent: [2026-12-07-call-sync-end-to-end.md](2026-12-07-call-sync-end-to-end.md)
- Related checklists:
  - Origin: [2026-12-07-call-sync-end-to-end.md](2026-12-07-call-sync-end-to-end.md)
- Affected paths: packages/auth/src/server.ts, packages/auth/src/expo.ts, packages/db/src,
  packages/db/drizzle, packages/db/test, packages/env/src, packages/entities/src/api-contracts,
  apps/api/src, apps/api/test, apps/api/scripts, .env.example
- Status legend: `[ ]` incomplete, `[/]` partial, `[x]` complete

## Change Tier

- Tier: standard (child of a large task)
- Disqualifiers: new tables and migration, new endpoints, authorization, new shared contracts.

## Rule Sources

- User decisions in the parent checklist (Better Auth organizations; employee sign-in).
- `skills/multi-tenant-isolation`: tenant id on every row, tenant taken from the session never the
  body, 404 for other tenants' records, isolation tests with two companies.
- `skills/pii-data-handling`: encrypt phone numbers and names at rest, keyed hash for matching, never
  log them.
- `skills/offline-sync`: idempotent uploads keyed by `(company, device, deviceCallId)`.
- `skills/authentication-rbac`: authenticate at the request boundary; fail closed.
- Organisation instructions: encryption at rest, parameterised data access through the ORM, no
  hard-coded secrets.
- `apps/api/AGENTS.md`: every controller handler documented for Swagger; env from
  `@call-tracker/env/server`.

## Small Task Breakdown

- [x] A. Auth: companies on Better Auth
  - [x] A1. Add the organization plugin and the Expo server plugin to `createMonorepoAuth`.
  - [x] A2. Add the organization client plugin to `createExpoAuthClient`.
  - [x] A3. Add `organization`, `member`, `invitation` tables and `session.active_organization_id` to
        `packages/db/src/auth-schema.ts` and `authTables`.
- [x] B. Database: call-tracking tables
  - [x] B1. `call_tracking.device`: id, organization_id, user_id, installation_id, platform, model,
        created_at, last_seen_at, last_sync_at; unique `(organization_id, user_id, installation_id)`.
  - [x] B2. `call_tracking.call_record`: id, organization_id, user_id, device_id, device_call_id,
        phone_number_ciphertext, phone_number_hash, contact_name_ciphertext, call_type, started_at,
        duration_sec, sim_subscription_id, received_at; unique
        `(organization_id, device_id, device_call_id)`; index `(organization_id, started_at)`.
  - [x] B3. Export the schema as `@call-tracker/db/call-tracking-schema`.
  - [x] B4. Generate one production migration (auth + call tracking) into `drizzle/auth`.
- [x] C. Environment: encryption keys
  - [x] C1. `CALL_DATA_ENCRYPTION_KEY` and `CALL_DATA_HASH_KEY` in `globalEnv`: optional, but when set
        they must be base64 that decodes to exactly 32 bytes; picked into `serverEnvSchema`.
  - [x] C2. Document both in `.env.example` with a generation command and no value.
- [x] D. Contracts in `@call-tracker/entities`
  - [x] D1. `callTypeSchema`, `callRecordUploadSchema` (limits below), upload request and response.
  - [x] D2. Device registration request and response.
- [x] E. API
  - [x] E1. `DATABASE` provider; auth instance provider built from it; handler provider reuses it.
  - [x] E2. `ActiveMemberGuard`: session required (401); active company and membership required
        (403); attaches `{ userId, organizationId, role }` to the request.
  - [x] E3. Zod validation pipe returning 400 with field errors.
  - [x] E4. `CallDataCipher`: AES-256-GCM encrypt/decrypt and HMAC-SHA256 phone hash; fails to
        construct without valid keys.
  - [x] E5. `POST /api/v1/devices`: idempotent registration for the caller in the active company.
  - [x] E6. `POST /api/v1/call-records/batch`: device must belong to caller and company (404
        otherwise); insert with conflict-ignore; respond `{ accepted, duplicates }`; update
        `last_sync_at`.
  - [x] E7. Swagger decorators for both handlers.
  - [x] E8. Demo seed script `pnpm --filter api seed:demo`.
- [x] F. Tests and validation (see Exact Test Cases).

## Implementation Contract

### Feature Boundaries

- Included: items A to F above.
- Excluded: row-level security policies (follow-up), reading call records back, dashboard endpoints,
  invitation e-mails, Idempotency-Key header (the natural key already makes retries safe).

### Route-Group Ownership

| Route group  | Entry routes                      | Owning feature                   | App-wide composition         |
| ------------ | --------------------------------- | -------------------------------- | ---------------------------- |
| Devices      | `POST /api/v1/devices`            | `apps/api/src/http/devices`      | `apps/api/src/app.module.ts` |
| Call records | `POST /api/v1/call-records/batch` | `apps/api/src/http/call-records` | `apps/api/src/app.module.ts` |

### User Journey

1. A signed-in member with an active company registers a phone and receives a device id.
2. The phone uploads up to 200 call records per request; retries never create duplicates.
3. Callers without a session get 401; callers without an active company membership get 403; a device
   id that is not theirs in that company returns 404; invalid bodies get 400. No rows change on any
   rejection.

### Contract Limits

| Field             | Rule                                                        |
| ----------------- | ----------------------------------------------------------- |
| deviceCallId      | string, 1 to 64 characters                                  |
| phoneNumber       | string, 0 to 32 characters (empty means private or unknown) |
| contactName       | string up to 200 characters, or null                        |
| type              | one of the eight call types used by the mobile app          |
| startedAt         | ISO 8601 date-time                                          |
| durationSec       | integer, 0 to 86400                                         |
| simSubscriptionId | integer or null                                             |
| records           | array of 1 to 200 items                                     |
| installationId    | UUID                                                        |
| platform          | `android`                                                   |
| model             | string up to 100 characters, or null                        |

### Complete Test Matrix

| Path                                               | Test IDs                                                                          |
| -------------------------------------------------- | --------------------------------------------------------------------------------- |
| Register device, first time and repeated           | TEST-SYNCAPI-001, 002                                                             |
| Register without session / without company         | TEST-SYNCAPI-003, 004                                                             |
| Register with invalid body                         | TEST-SYNCAPI-005                                                                  |
| Upload new, repeated, overlapping, in-batch dupes  | TEST-SYNCAPI-006, 007, 008, 009                                                   |
| Upload without session / removed membership        | TEST-SYNCAPI-010, 011                                                             |
| Upload with other user's or other company's device | TEST-SYNCAPI-012, 013                                                             |
| Upload size limits and field rules                 | TEST-SYNCAPI-014 to 018                                                           |
| Encryption and hashing                             | TEST-CALLCRYPTO-001 to 006                                                        |
| Env key rules                                      | TEST-SYNCENV-001, 002, 003                                                        |
| Migration contents                                 | TEST-SYNCDB-001, 002                                                              |
| Row-level security                                 | Limitation: deferred to follow-up                                                 |
| Demo seed script                                   | Limitation: manual run against a real database; not runnable here (no PostgreSQL) |

### Unresolved Conflicts

- None.

## Exact Test Cases

Shared fixtures for API cases: Nest app built from `AppModule` with the `DATABASE` provider replaced
by an in-memory PostgreSQL (PGlite) migrated with the generated migration; synthetic users
`alice@example.test` (company A member), `bob@example.test` (company A member),
`carol@example.test` (company B member), password `correct-horse-1`; random 32-byte test keys created
in the Vitest setup file. Test place for API cases: `apps/api/test/call-sync.e2e-spec.ts`. Planned
command for API cases: `pnpm --filter api test:api:e2e`. Expected result before the code change for
API cases: the suite fails because the routes and providers do not exist yet.

- [x] TEST-SYNCAPI-001
  - Small task: E5. Source: user journey step 1. Test place: API e2e.
  - Starting state: Alice signed in, company A active, no devices.
  - Exact input or fixture: `{ installationId: "3f1c...-uuid", platform: "android", model: "Pixel 8" }`.
  - Interaction steps: POST `/api/v1/devices` with Alice's session cookie.
  - Main behavior: registration. Expected result: 201 and `{ deviceId: <uuid> }`.
  - Must change: one device row with company A and Alice. Must not happen: none.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-002
  - Small task: E5. Source: offline-sync idempotency. Test place: API e2e.
  - Starting state: after TEST-SYNCAPI-001 input was registered once.
  - Exact input or fixture: the same body again. Interaction steps: POST twice.
  - Main behavior: idempotent registration. Expected result: 201 with the same `deviceId` both times.
  - Must change: `last_seen_at` only. Must not happen: a second device row.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-003
  - Small task: E2. Source: authentication-rbac. Test place: API e2e.
  - Starting state: no cookie. Exact input or fixture: valid body from 001.
  - Interaction steps: POST `/api/v1/devices` without a cookie.
  - Main behavior: authentication required. Expected result: 401.
  - Must change: nothing. Must not happen: a device row.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-004
  - Small task: E2. Source: multi-tenant-isolation. Test place: API e2e.
  - Starting state: Dave signed in, member of no company, so no active company.
  - Exact input or fixture: valid body. Interaction steps: POST `/api/v1/devices`.
  - Main behavior: company required. Expected result: 403.
  - Must change: nothing. Must not happen: a device row.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-005
  - Small task: E3, D2. Source: contract limits. Test place: API e2e.
  - Starting state: Alice signed in. Exact input or fixture: `{ installationId: "not-a-uuid", platform: "android" }`.
  - Interaction steps: POST `/api/v1/devices`.
  - Main behavior: body validation. Expected result: 400 with an error naming `installationId`.
  - Must change: nothing. Must not happen: a device row.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-006
  - Small task: E6, E4. Source: user journey step 2; pii-data-handling. Test place: API e2e.
  - Starting state: Alice's device registered. Exact input or fixture: records `c1`
    (`+91 98765 43210`, "Ravi", outgoing, 65 s) and `c2` (`+15550100`, null, missed, 0 s).
  - Interaction steps: POST `/api/v1/call-records/batch`.
  - Main behavior: new records stored. Expected result: 201 `{ accepted: 2, duplicates: 0 }`.
  - Must change: two rows with company A, Alice, the device; stored phone and name differ from the
    plain text and decrypt back to it; `phone_number_hash` set; device `last_sync_at` set.
  - Must not happen: plain phone numbers or names in any stored column.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-007
  - Small task: E6. Source: offline-sync. Test place: API e2e.
  - Starting state: after 006. Exact input or fixture: the same two records.
  - Interaction steps: POST the batch again.
  - Main behavior: retry safety. Expected result: 201 `{ accepted: 0, duplicates: 2 }`.
  - Must change: nothing in `call_record`. Must not happen: duplicate rows.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-008
  - Small task: E6. Source: offline-sync. Test place: API e2e.
  - Starting state: after 006. Exact input or fixture: `c2` (already stored) and new `c3`.
  - Interaction steps: POST the batch.
  - Main behavior: partial overlap. Expected result: 201 `{ accepted: 1, duplicates: 1 }`.
  - Must change: one new row (`c3`). Must not happen: a second `c2` row.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-009
  - Small task: E6. Source: offline-sync. Test place: API e2e.
  - Starting state: device registered, no records. Exact input or fixture: `c9` listed twice in one batch.
  - Interaction steps: POST the batch.
  - Main behavior: in-batch duplicates. Expected result: 201 `{ accepted: 1, duplicates: 1 }`.
  - Must change: one row. Must not happen: an error or two rows.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-010
  - Small task: E2. Source: authentication-rbac. Test place: API e2e.
  - Starting state: no cookie. Exact input or fixture: valid batch with Alice's device id.
  - Interaction steps: POST the batch. Main behavior: authentication required.
  - Expected result: 401. Must change: nothing. Must not happen: rows written.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-011
  - Small task: E2. Source: multi-tenant-isolation (stale membership). Test place: API e2e.
  - Starting state: Bob signed in with company A active, device registered, then removed from company A.
  - Exact input or fixture: valid batch with Bob's device id. Interaction steps: POST the batch.
  - Main behavior: membership re-checked on every request. Expected result: 403.
  - Must change: nothing. Must not happen: rows written.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-012
  - Small task: E6. Source: multi-tenant-isolation (ownership). Test place: API e2e.
  - Starting state: Alice's device registered; Bob signed in, company A active, still a member.
  - Exact input or fixture: valid batch using Alice's device id. Interaction steps: Bob posts it.
  - Main behavior: device ownership. Expected result: 404.
  - Must change: nothing. Must not happen: rows written for Alice's device.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-013
  - Small task: E6. Source: multi-tenant-isolation (cross-company). Test place: API e2e.
  - Starting state: Alice's device registered in company A; Carol signed in with company B active.
  - Exact input or fixture: valid batch using Alice's device id. Interaction steps: Carol posts it.
  - Main behavior: company scope. Expected result: 404 (not 403, so existence is not revealed).
  - Must change: nothing. Must not happen: rows in company A or B.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-014
  - Small task: D1, E3. Source: contract limits. Test place: API e2e.
  - Starting state: Alice's device registered. Exact input or fixture: `records: []`.
  - Interaction steps: POST the batch. Main behavior: minimum size.
  - Expected result: 400 naming `records`. Must change: nothing. Must not happen: rows written.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-015
  - Small task: D1, E3. Source: contract limits. Test place: API e2e.
  - Starting state: Alice's device registered. Exact input or fixture: 200 distinct records, then 201.
  - Interaction steps: POST 200, then POST 201. Main behavior: maximum size boundary.
  - Expected result: 200 records give 201 `{ accepted: 200, duplicates: 0 }`; 201 records give 400.
  - Must change: 200 rows after the first call only. Must not happen: rows from the 201-record call.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-016
  - Small task: D1. Source: contract limits. Test place: API e2e.
  - Starting state: device registered. Exact input or fixture: one record with `durationSec: -1`.
  - Interaction steps: POST. Main behavior: duration lower bound. Expected result: 400.
  - Must change: nothing. Must not happen: rows written.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-017
  - Small task: D1. Source: contract limits. Test place: API e2e.
  - Starting state: device registered. Exact input or fixture: one record with `startedAt: "yesterday"`.
  - Interaction steps: POST. Main behavior: date format. Expected result: 400.
  - Must change: nothing. Must not happen: rows written.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).
- [x] TEST-SYNCAPI-018
  - Small task: D1. Source: contract limits. Test place: API e2e.
  - Starting state: device registered. Exact input or fixture: one record with `type: "conference"`.
  - Interaction steps: POST. Main behavior: call type enum. Expected result: 400.
  - Must change: nothing. Must not happen: rows written.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: suite failed to load (modules missing), then all 18 failed at sign-up (`account.issuer` missing). Passing rerun: passed (18 of 18 call-sync cases, 21 of 21 e2e tests).

Cipher cases: test place `apps/api/src/infra/crypto/call-data-cipher.spec.ts`; planned command
`pnpm --filter api test:unit`; expected result before the code change: fails because the module does
not exist. Fixture: two random 32-byte keys.

- [x] TEST-CALLCRYPTO-001
  - Small task: E4. Source: pii-data-handling. Test place: unit. Starting state: cipher with test keys.
  - Exact input or fixture: `"+91 98765 43210"`. Interaction steps: encrypt, then decrypt.
  - Main behavior: round trip. Expected result: the original text.
  - Must change: none. Must not happen: ciphertext containing the plain text.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed, module missing. Passing rerun: passed (6 of 6).
- [x] TEST-CALLCRYPTO-002
  - Small task: E4. Source: AES-GCM needs a unique nonce. Test place: unit.
  - Starting state: same cipher. Exact input or fixture: `"Ravi"` twice. Interaction steps: encrypt twice.
  - Main behavior: random nonce. Expected result: two different ciphertexts.
  - Must change: none. Must not happen: identical output.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed, module missing. Passing rerun: passed (6 of 6).
- [x] TEST-CALLCRYPTO-003
  - Small task: E4. Source: authenticated encryption. Test place: unit.
  - Starting state: ciphertext of `"Ravi"` with one character changed.
  - Exact input or fixture: tampered string. Interaction steps: decrypt.
  - Main behavior: tamper detection. Expected result: throws.
  - Must change: none. Must not happen: returning altered text.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed, module missing. Passing rerun: passed (6 of 6).
- [x] TEST-CALLCRYPTO-004
  - Small task: E4. Source: pii-data-handling (normalise before hashing). Test place: unit.
  - Starting state: same cipher. Exact input or fixture: `"+91 98765-43210"` and `"+919876543210"`.
  - Interaction steps: hash both. Main behavior: formatting ignored. Expected result: equal hashes.
  - Must change: none. Must not happen: different hashes.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed, module missing. Passing rerun: passed (6 of 6).
- [x] TEST-CALLCRYPTO-005
  - Small task: E4. Source: hashing must distinguish numbers. Test place: unit.
  - Starting state: same cipher. Exact input or fixture: `"+15550100"` and `"+15550101"`.
  - Interaction steps: hash both. Main behavior: distinct numbers. Expected result: different hashes.
  - Must change: none. Must not happen: equal hashes.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed, module missing. Passing rerun: passed (6 of 6).
- [x] TEST-CALLCRYPTO-006
  - Small task: E4. Source: fail closed without keys. Test place: unit.
  - Starting state: none. Exact input or fixture: keys `undefined` and a 16-byte key.
  - Interaction steps: construct the cipher. Main behavior: key validation.
  - Expected result: throws an error naming the missing or invalid variable, without the key value.
  - Must change: none. Must not happen: a usable cipher.
  - Planned command: shared. Expected result before the code change: shared.
  - First observed run: failed, module missing. Passing rerun: passed (6 of 6).

Env cases: test place `packages/env/test` (existing package tests) or the closest existing env test
file; planned command `pnpm --filter @call-tracker/env test`.

- [x] TEST-SYNCENV-001
  - Small task: C1. Source: contract for keys. Test place: env test.
  - Starting state: none. Exact input or fixture: both keys set to base64 of 32 random bytes.
  - Interaction steps: parse with `serverEnvSchema`. Main behavior: valid keys accepted.
  - Expected result: parse succeeds and returns both keys. Must change: none. Must not happen: errors.
  - Planned command: shared. Expected result before the code change: fails (keys are stripped).
  - First observed run: failed, keys stripped (`undefined`). Passing rerun: passed (5 of 5 env tests).
- [x] TEST-SYNCENV-002
  - Small task: C1. Source: contract for keys. Test place: env test.
  - Starting state: none. Exact input or fixture: `CALL_DATA_ENCRYPTION_KEY` = base64 of 16 bytes.
  - Interaction steps: parse. Main behavior: wrong length rejected.
  - Expected result: parse fails naming `CALL_DATA_ENCRYPTION_KEY`. Must change: none.
  - Must not happen: the key value in the error. Planned command: shared.
  - Expected result before the code change: passes silently (key unknown and stripped), so the test fails.
  - First observed run: failed, parse succeeded. Passing rerun: passed; error path is `CALL_DATA_ENCRYPTION_KEY` and does not contain the key.

- [x] TEST-SYNCENV-003
  - Small task: C1, C2. Source: `.env.example` ships empty values. Test place: env test.
  - Starting state: none. Exact input or fixture: both keys set to `""`.
  - Interaction steps: parse with `serverEnvSchema`. Main behavior: empty means not set.
  - Expected result: both keys `undefined`. Must change: none. Must not happen: a base64 error.
  - Planned command: `pnpm --filter @call-tracker/env test`. Expected result before the code change:
    fails with "Must be base64". First observed run: failed as expected. Passing rerun: passed.

Migration cases: test place `packages/db/test/auth-migration.test.mjs`; planned command
`pnpm --filter @call-tracker/db test`.

- [x] TEST-SYNCDB-001
  - Small task: A3, B4. Source: Better Auth organization tables. Test place: migration test.
  - Starting state: generated migration. Exact input or fixture: SQL files in `drizzle/auth`.
  - Interaction steps: read SQL. Main behavior: organization tables present.
  - Expected result: `auth.organization`, `auth.member`, `auth.invitation` tables and an
    `active_organization_id` column on `auth.session`.
  - Must change: none. Must not happen: none.
  - Planned command: shared. Expected result before the code change: fails (no migration folder).
  - First observed run: failed, `drizzle/auth` did not exist (ENOENT). Passing rerun: 11 passed, 0 failed.
- [x] TEST-SYNCDB-002
  - Small task: B1, B2, B4. Source: offline-sync and multi-tenant-isolation. Test place: migration test.
  - Starting state: generated migration. Exact input or fixture: SQL files in `drizzle/auth`.
  - Interaction steps: read SQL. Main behavior: call-tracking tables present.
  - Expected result: `call_tracking.device` and `call_tracking.call_record`, and a unique index over
    `organization_id`, `device_id`, `device_call_id`.
  - Must change: none. Must not happen: none.
  - Planned command: shared. Expected result before the code change: fails.
  - First observed run: failed, `drizzle/auth` did not exist (ENOENT). Passing rerun: 11 passed, 0 failed.

## Implementation

- [x] Follows the Small Task Breakdown order A, B, C, D, E; tests written before each implementation
      step and their first run recorded here.

## Verification

- [x] `pnpm --filter @call-tracker/db test` (11 passed)
- [x] `pnpm --filter api test:unit` (11 passed) and `pnpm --filter api test:api:e2e` (21 passed)
- [x] `pnpm --filter api lint` and `pnpm --filter api typecheck`; lint for db, auth, entities, env
- [x] `pnpm swagger:check` (exit 0)
- [/] `pnpm build` — API, db, auth, entities, env built individually; full workspace build runs in the
  pre-commit hook.

## Validation Notes

- TEST-SYNCDB first run: the template's own auth-migration test also failed because no production
  migration had ever been generated.
- First generated migration had no `CREATE SCHEMA` statements: drizzle-kit only emits schemas whose
  `pgSchema` objects are exported. Exported `authSchema` and `callTrackingSchema`, regenerated.
- drizzle-kit 0.31 writes `CREATE SCHEMA "auth"` (no `IF NOT EXISTS`). The template assertion expected
  the older wording, so both migration tests now accept either form; the behavior checked (schema is
  created) is unchanged.
- `drizzle-orm/pg-core` added to the db package's Vite externals so each schema entry does not bundle
  its own copy.
- Auth: the inferred Better Auth type (with plugins) could not be emitted in `.d.ts` because `zod`
  was not a direct dependency of `@call-tracker/auth` (TS2883). Added `zod` as a dependency instead
  of widening the return type back to the plugin-less `ReturnType<typeof betterAuth>`.
- Auth: `better-auth/plugins` and `better-auth/client/plugins` added to Vite externals (the first
  build bundled Better Auth into `dist/server.js`, 620 kB).
- Env: `AUTH_TRUSTED_ORIGINS` default and `.env.example` now include `calltracker://`, the Expo app
  scheme. Added TEST-SYNCENV-003 after noticing `.env.example` empty values would fail validation.
- API types: the API compiles as CommonJS and the db package as ES modules, so TypeScript loaded two
  `drizzle-orm` declaration files and rejected the shared table types (TS2345). Following the
  template's reference-app precedent, the production queries moved into `@call-tracker/db/call-tracking`
  (`upsertDevice`, `deviceBelongsTo`, `markDeviceSynced`, `insertNewCallRecords`), wrapped by thin
  API repositories, and the PGlite test database moved to `@call-tracker/db/testing`. The API no
  longer depends on `drizzle-orm` or PGlite directly.
- Pre-existing template defect found by TEST-SYNCAPI first run: Better Auth 1.7 requires
  `account.issuer`, which the template's auth schema lacked, so every sign-up failed with
  "The field issuer does not exist". Added `issuer` (not null) and a unique index on
  `(issuer, account_id)`. The migration had never been applied, so it was regenerated rather than
  followed by a second migration.
- Better Auth sign-up, organization, and session endpoints work behind Nest's default body parser
  (verified by the e2e suite).
- E8 seed script: development only, refuses `NODE_ENV=production`, takes passwords as arguments
  (never generated or stored), writes IDs and e-mails (no passwords) to git-ignored
  `data/generated/demo-seed.json`. Not idempotent; rerunning with the same e-mails fails with a
  clear error. Checked: builds, and missing options are reported. Not run against PostgreSQL here.
- Pre-commit review: `packages/db/.gitignore` ignored the whole `drizzle` folder, so its
  `!drizzle/auth/` exception never applied and the production migration could not be committed (the
  template's own migration test assumed it would be). Changed the rule to `drizzle/*` so
  `drizzle/auth/` is tracked; verified with `git check-ignore -v`.
