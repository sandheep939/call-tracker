# Call Tracker

pnpm workspace powered by Turborepo, Just, Husky, lint-staged, and Conventional Commits.

## Native apps and reference profiles

Vite and NestJS are initialized through their native CLIs. Native Vite source, configuration, scripts, dependency placement, and dependency versions remain authoritative. Every observed React TypeScript variant receives an isolated application under reference/; missing reference dependencies and separate reference lifecycle scripts are added without replacing the selected Vite files. React Router v7, TanStack Router, RedwoodSDK, and Vike receive separate code-only references under reference/. Setup does not add or replace configuration, dependencies, or scripts for these examples, and they are not independently runnable. Other Vite choices remain fresh native apps without web reference mode. Every generated NestJS app receives the NestJS reference profile. Custom-path and unsupported native apps remain untouched during template updates, and Copier does not recreate their canonical placeholder directories. Vite's own interactive wizard chooses the framework, variant, and linter. Setup observes confirmed answers without changing them; an unrecognized choice remains a native app without web reference mode.

## Template updates

Project setup creates .venv with pinned Copier dependencies and writes the final pnpm lockfile after combining native apps with reference profiles. New projects include a committed .env.example with safe local defaults and create a matching ignored .env automatically. Edit .env for local values; template updates preserve it. mise.toml declares the latest Python runtime. No separate updater bootstrap is required. Setup initializes Git on main without creating a commit, so create the baseline commit before the first update.

This project records its Copier source and version in .copier-answers.yml and its selected stack in .mono-stack.json. Run updates from a clean working tree.

Project setup stores any --git-host-alias value in the local Git configuration automatically. Because .git/config is not committed, configure the alias once after cloning the project elsewhere or when repairing a project:

    git config --local mono-stack.template-host-alias github-webknot

Omit the setting when generic GitHub SSH works. Run updates through the wrapper so Copier keeps the generic source URL while Git uses the local alias when needed:

    pnpm template:update

Review and resolve any reported conflicts, then run just check.

## Structure

- `apps/web`: example frontend-style app
- `apps/server`: example API-style app (NestJS)
- `apps/next`: Next.js reference app
- `apps/expo`: Expo React Native reference app
- `apps/mobile`: bare React Native reference app
- `apps/playwright`: Playwright browser regression tests
- `apps/maestro`: Maestro mobile regression flows
- `packages/api-client`: shared Axios API client helpers
- `packages/config`: shared config
- `packages/env`: shared T3 env + Zod validation
- `packages/db`: shared Drizzle database connection helpers
- `packages/entities`: shared API contracts
- `packages/query-client`: shared TanStack Query hooks
- `packages/ui`: shared web UI components and styles

## Commands

```sh
pnpm install
pnpm dev
pnpm build
pnpm lint
pnpm typecheck
pnpm package:create billing
```

`pnpm dev` (and `pnpm dev:reference`) open Turborepo's interactive terminal UI: each app's dev
server runs in its own pane. Focus a pane with the arrow keys or its shown number, then type into
it directly — this is how to send interactive keypresses (React Native Metro's `r`/`d`, the Expo
CLI's `r`/`m`) to a specific app while every other dev server keeps running. Running one app by
itself in its own terminal (`pnpm --filter mobile dev`, `pnpm --filter expo dev`, etc.) still
works too.

Generated projects assign separate `dev` and `reference` ports to every app instance in
`.mono-stack.json`. Ports are checked during allocation, occupied ports are skipped, and the
assignment is reused when the project starts again. This prevents multiple Vite, Next, Nest, Expo,
or React Native instances from attempting to bind the same port.

Or with Just:

```sh
just install
just setup
just check
just package-create billing
```

`just setup` installs the frozen workspace lockfile, starts the Docker Compose services, and builds
the workspace. The project creator asks whether to run this recipe automatically after generation;
declining leaves the same command as the next step.

## Creating packages

Create minimal Vite library packages with:

```sh
pnpm package:create <project-name>
```

The script creates `packages/<project-name>` under the stable `@repo` workspace scope. For example,
`pnpm package:create billing` creates `packages/billing` with package name `@call-tracker/billing`.

It creates `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, and `src/index.ts`, then refuses to overwrite an existing package unless `--force` is passed.

Use absolute `@/...` imports in implementation files. Use relative exports in barrel files such as `src/index.ts` and nested `index.ts` files so emitted `.d.ts` files stay portable for consumers.

Validate a new package with:

```sh
pnpm --filter @call-tracker/<project-name> build
pnpm --filter @call-tracker/<project-name> typecheck
pnpm --filter @call-tracker/<project-name> lint
```

## API contracts

`packages/entities` (`@call-tracker/entities`) owns shared API contracts. Define each contract as a Zod schema plus inferred TypeScript type there, then import both schema and type from consumer projects. Frontend and backend packages should not hand-write API contract types locally.

Concrete reference contracts live under `packages/entities/example/` rather than exported `src/`
code. Create product contracts under `packages/entities/src/api-contracts` and export them from
`src/index.ts`.

Example export pattern:

```ts
import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.literal("ok")
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
```

## Environment config

`packages/env` (`@call-tracker/env`) owns workspace env validation. Put every env schema in the `globalEnv` Zod object, then derive app-specific envs with `globalEnv.pick(...).shape`.

Import parsed app envs from subpaths so each app validates only its own required variables:

```ts
import { webEnv } from "@call-tracker/env/web";
import { serverEnv } from "@call-tracker/env/server";
```

The package root exports `globalEnv`, picked validators (`webEnvSchema`, `webServerEnvSchema`, `webClientEnvSchema`, `serverEnvSchema`), and factory functions (`createWebEnv`, `createServerEnv`) for composition/testing without eagerly validating app-specific envs.

## Database

`packages/db` (`@call-tracker/db`) owns shared Drizzle database connection helpers. Example tables live under
`packages/db/example/schema/`; exported `src/` code stays connection-only.

Database configuration is read through `@call-tracker/env/server`, not directly from `process.env`.

## Container services

Generated projects include `compose.yaml` for local infrastructure. Start the containerized services
with:

```sh
cp .env.example .env
docker compose up -d
```

The generated application uses the `postgres` and `redis` Compose services. pgAdmin is available at
`http://127.0.0.1:5050`. OpenDesign is available at `http://127.0.0.1:7456`, and OpenPanel's
dashboard is available at `http://127.0.0.1:3002`.

Service data is stored in Docker-managed named volumes. Act mounts the Docker socket because it
launches workflow containers. QEMU requires `/dev/kvm` and `/dev/net/tun`, so it requires a Linux
Docker host with KVM support; Docker Desktop on macOS may not expose those devices. The generated
application itself is not containerized yet; the project Dockerfile is planned separately.

## Portable agent skills

Repository skills live in `skills/<skill-name>/` and are synchronized into the
native discovery locations for Codex, Claude Code, and OpenCode. Each skill has
`SKILL.md` plus the required `scripts/`, `references/`, `assets/`, `templates/`,
and `examples/` directories.

Create a skill with:

```sh
pnpm skills:create my-skill --description "Explain when this skill should run."
```

If an agent creates or edits a skill directly under `.agents/skills/`,
`.claude/skills/`, or `.opencode/skills/`, reconcile it with:

```sh
pnpm skills:sync
```

The pre-commit hook checks the exact staged snapshot and rejects drift between
the canonical and native copies. It does not rewrite or stage files. Before
committing skill changes, run:

```sh
pnpm skills:sync
git add skills .agents/skills .claude/skills .opencode/skills .skills-sync.json
pnpm skills:check
```

Remove a skill from every location with `pnpm skills:remove <skill-name>`.

## License

Licensed under the [MIT License](LICENSE). Copyright (c) 2026 Webknot Technologies.
