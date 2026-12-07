---
name: db-migrations
description: "Use when changing the database schema, writing or reviewing Drizzle migrations in packages/db, adding indexes or constraints, backfilling data, seeding development or test data, or planning a schema rollout. Keeps migrations reviewable, reversible in practice, safe on large tables, and in step with application deployments."
---

# Database Migrations

The schema in `packages/db` is the source of truth. Migrations are generated from it, reviewed as
code, and applied the same way in every environment.

## Workflow

1. Change the Drizzle schema.
2. Generate a migration with the package's drizzle-kit script; never hand-edit a migration that has
   been applied anywhere.
3. Read the generated SQL. Rename columns explicitly; do not accept a drop-and-add that loses data.
4. Apply locally against the compose Postgres, run the API tests, then commit schema and migration
   together.

## Safe changes

- Use expand and contract for anything that breaks running code: add the new column or table,
  deploy code that writes both, backfill, switch reads, then remove the old column in a later
  release.
- New columns on large tables are nullable or have a constant default; add `NOT NULL` after the
  backfill.
- Create indexes on large tables with `CREATE INDEX CONCURRENTLY` in a migration that does not run in
  a transaction.
- Backfills run in batches, are idempotent, and can resume.
- Every tenant-owned table follows `multi-tenant-isolation` (tenant column, index, RLS policy).

## Data and secrets

- Seed scripts use synthetic data only and never run in production.
- Connection strings come from environment variables or the secret manager; migrations never contain
  credentials.
- Production databases require TLS and encryption at rest.

## Verification

- Migration applies cleanly to an empty database and to a copy of the previous release's schema.
- API tests pass after migration.
- For risky changes, write the rollback or forward-fix plan in the pull request.
