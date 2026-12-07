# @call-tracker/env

Workspace environment validation package built with T3 env and Zod.

## Usage

Import parsed app envs from subpaths:

```ts
import { serverEnv } from "@call-tracker/env/server";
import { webEnv } from "@call-tracker/env/web";
```

Import validators and factory functions from the package root:

```ts
import { createServerEnv, globalEnv } from "@call-tracker/env";
```

## Development

```sh
pnpm --filter @call-tracker/env build
pnpm --filter @call-tracker/env typecheck
pnpm --filter @call-tracker/env lint
```
