---
name: multi-tenant-isolation
description: "Use when creating or changing database tables, queries, repositories, API endpoints, auth guards, background jobs, caches, file storage, exports, or reports in a system that serves several client companies. Enforces that every read and write is scoped to the caller's tenant and that tests prove one tenant can never see or change another tenant's data."
---

# Multi-Tenant Isolation

Each client company is a tenant. A cross-tenant leak of call data is the worst failure this product
can have, so isolation is enforced in several layers, not just in controllers.

## Data model

- Every tenant-owned table has a non-null `tenant_id` column, a foreign key to `tenants`, and an
  index that starts with `tenant_id`.
- Unique constraints include `tenant_id` (for example `(tenant_id, device_id, device_call_id)`).
- Enable PostgreSQL row-level security on tenant-owned tables with a policy on
  `current_setting('app.tenant_id')`; the application sets it per transaction with
  `SET LOCAL` using a bound parameter.
- The application database role is not the table owner and does not have `BYPASSRLS`.

## Application layer

- Derive the tenant from the authenticated session or device token, never from a request body,
  query string, or header the client controls.
- Repositories take `tenantId` as a required argument; there is no unscoped query helper.
- Background jobs, queues, and caches carry the tenant id in the payload and key; cache keys are
  prefixed with the tenant id.
- Object storage paths are prefixed by tenant, and signed URLs are issued only after a tenant check.
- Admin or support tooling that spans tenants is a separate, audited code path.

## Tests

- For every tenant-scoped endpoint, a test creates two tenants and proves tenant B gets 404 (not 403,
  to avoid leaking existence) for tenant A's records on read, update, delete, and list.
- A database-level test proves RLS blocks a query run without the tenant setting.
- Export and report tests assert only the caller's tenant rows appear.
