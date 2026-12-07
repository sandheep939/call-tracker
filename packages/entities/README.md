# @call-tracker/entities

Shared API Zod contracts and inferred TypeScript types.

## Usage

Define each API contract as a Zod schema plus an inferred type, then export real project contracts from `src/api-contracts` through `src/index.ts`.

Template sample contracts live under `example/` and are not exported from the package root.

## Development

```sh
pnpm --filter @call-tracker/entities build
pnpm --filter @call-tracker/entities typecheck
pnpm --filter @call-tracker/entities lint
```
