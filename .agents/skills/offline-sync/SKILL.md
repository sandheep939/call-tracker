---
name: offline-sync
description: "Use when designing, implementing, reviewing, or debugging data sync from devices to the API: cursors, batching, retries, background sync jobs, idempotent upload endpoints, server-side de-duplication, conflict or clock-skew handling, and sync status reporting. Applies to call-log upload from the mobile app and any other device-to-server queue."
---

# Offline Sync

Phones go offline, get killed in the background, and have wrong clocks. Sync must be safe to repeat
at any point without losing or duplicating data.

## Device side

- Keep a persisted cursor per device and SIM. Advance it only after the server confirms the batch.
- Read and upload in bounded batches (for example 200 to 500 rows); loop while the batch was full.
- When a batch is cut off by the limit, re-read rows that share the boundary timestamp; rely on
  server de-duplication instead of risking skipped rows (see `nextCursor` in the call-log mapper).
- Run sync from WorkManager with network constraints and exponential backoff; trigger an extra run
  after app start and after permission grant.
- Store pending batches locally only if needed, encrypted, and delete them after confirmation.

## Server side

- Upload endpoints are idempotent: each record has a natural key
  (`tenantId + deviceId + deviceCallId`) with a unique constraint, and inserts use upsert or
  `ON CONFLICT DO NOTHING`.
- Accept an `Idempotency-Key` header per batch and return the stored result on retry.
- Validate every record with the shared contract; reject the batch with field-level errors rather
  than storing partial garbage.
- Record both the device timestamp and the server receive time; never trust the device clock for
  ordering security-relevant events. Flag large skews.

## Status and observability

- Expose last successful sync time, pending count, and last error code per device to the dashboard.
- Emit structured events for batch start, success, rejection count, and failure without phone
  numbers (see `observability` and `pii-data-handling`).

## Tests

- Cursor never moves backwards and never skips tied timestamps.
- Replaying the same batch twice stores each record once.
- A failed upload leaves the cursor unchanged.
- Malformed records are rejected with clear errors and do not block valid devices.
