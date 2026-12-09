# AGENTS.md

## Purpose

`server` is a NestJS app scaffolded via `nest new`. It is the workspace's real API app.

The main application (`src/`) exposes health, production Better Auth (email/password plus the organization plugin: one organization per client company), and the call-sync API (`POST /api/v1/devices`, `POST /api/v1/call-records/batch`). All example/reference modules (database, users, todos, todo-items, auth) live in `reference/` and can be run as a separate Nest application for demonstration or copy-paste purposes.

## Rules

- Invoke the `authentication-rbac` skill before changing generated authentication, sessions, roles,
  permissions, ownership, protected endpoints, or authorization tests. Enforce authorization before
  protected reads and writes; route/UI guards are not a data boundary.

- This app intentionally keeps Nest's default CommonJS runtime (no `"type": "module"` in `package.json`, so it runs as CommonJS at runtime despite `tsconfig.json`'s `module`/`moduleResolution: "nodenext"`; its own `eslint.config.mjs`/`.prettierrc`, Vitest) instead of the repo's ESM-everywhere convention — same kind of deliberate, self-contained exception `packages/entities` and `packages/env` make for their own build tooling.
- Do not read `process.env` directly. Import config from `@call-tracker/env/server` (see `serverEnv` usage in `src/main.ts`) or `@call-tracker/env/reference-server` for the reference entry point.
- Add any new required environment variables to `packages/env`'s `globalEnv` first, then pick them into `serverEnvSchema` or `referenceServerEnvSchema`, before consuming them here.
- The reference server (`reference/main.ts`) is the only place that imports `@call-tracker/db/example`. The real server (`src/`) must not depend on example database modules or example CRUD code.
- The real server gets its PostgreSQL connection from the global `DATABASE` provider (`src/infra/db/database.module.ts`). Production queries live in `@call-tracker/db/call-tracking` and are wrapped by repositories under `src/infra/db/repositories/`; this keeps Drizzle's ES-module types inside the db package (this app compiles as CommonJS).
- Call-sync endpoints use `ActiveMemberGuard`: a session is required (401) and the caller must still be a member of the session's active organization (403). The company id always comes from the session, never from the request body. A device that is not the caller's in that company returns 404.
- Phone numbers and contact names are encrypted with `CallDataCipher` (AES-256-GCM, keys `CALL_DATA_ENCRYPTION_KEY` and `CALL_DATA_HASH_KEY`); the app refuses to start without valid keys. Never log these values.
- Request bodies are validated with `ZodValidationPipe` and the shared schemas from `@call-tracker/entities`; DTO classes exist only for OpenAPI.
- Production auth transport belongs under `src/http/auth/`; Better Auth and PostgreSQL adapter construction belongs under `src/infra/auth/`.
- `src/app.module.ts` is the composition root and imports the production auth module. Do not put production auth files at the `src/` root.
- Production auth currently supports PostgreSQL email/password only. OAuth providers and email delivery are intentionally deferred.
- Production OpenAPI JSON is served at `/api/docs-json` and Swagger UI at `/api/docs`. Every `src/**/*.controller.ts` HTTP handler must have `@ApiOperation` and at least one `@Api*Response`; `pnpm swagger:check` enforces this in pre-commit. Health DTOs are transport adapters over entity-owned schemas, while Better Auth remains a documented delegation boundary rather than duplicated DTO contracts.
- Controllers in the reference area skip request validation (no `class-validator`/DTO pipes) for demo simplicity — a real project should add a `ValidationPipe` and validated DTOs.

## Source Layout

```text
src/
  main.ts                  # real server entry point
  swagger.ts               # OpenAPI/Swagger UI bootstrap and local URL helper
  app.module.ts            # real server composition root
  app.controller.ts        # GET /health
  app.service.ts
  http/
    auth/
      auth.controller.ts   # /api/auth/* transport boundary
      auth.module.ts
      auth.controller.spec.ts
    call-sync/             # devices and call-records controllers, OpenAPI DTOs
    validation/            # ZodValidationPipe
  application/call-sync/   # register-device and upload-call-records use cases
  domain/call-sync/        # Actor, DeviceNotFoundError, phone-number normalization
  infra/
    auth/
      auth.provider.ts     # Better Auth instance (MONOREPO_AUTH)
      auth-handler.provider.ts
      auth.constants.ts
    crypto/                # CallDataCipher and its provider
    db/                    # DATABASE provider and repositories
  scripts/
    seed-demo.ts           # pnpm --filter api seed:demo (development only)
reference/
  main.ts                  # reference server entry point
  app.module.ts            # reference server module
  database/
    database.module.ts       # provides EXAMPLE_DB, migrates and seeds demo schema on startup
    database.constants.ts
  users/                     # GET/POST/PATCH/DELETE /users
  todos/                     # GET/POST/PATCH/DELETE /todos
  todo-items/                # GET/POST/PATCH/DELETE /todo-items
  auth/                      # /auth/accounts, /auth/sessions
test/
  app.e2e-spec.ts
  call-sync.e2e-spec.ts    # uses PGlite via @call-tracker/db/testing
  support/                 # test app and synthetic user helpers (import as @test/...)
```

Each resource module in `reference/` follows the same shape: a `*.controller.ts` (HTTP routes), a `*.service.ts` (thin wrapper injecting `EXAMPLE_DB` and calling into `@call-tracker/db/example`'s CRUD functions), and a `*.module.ts` wiring them together.

## Running the reference server

The reference server is a separate Nest application within the same app package:

```sh
pnpm --filter api dev:reference
```

It listens on `REFERENCE_PORT` (default `3001`).

## Validation

Run from the repo root:

```sh
pnpm --filter api build
pnpm --filter api build:reference
pnpm --filter api typecheck
pnpm --filter api lint
pnpm --filter api test:unit
pnpm --filter api test:api:e2e
pnpm --filter api dev
pnpm --filter api dev:reference
```
