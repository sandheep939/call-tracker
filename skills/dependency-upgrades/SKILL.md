---
name: dependency-upgrades
description: "Use when adding, removing, or upgrading npm packages, Gradle or CocoaPods dependencies, React Native, NestJS, Vite, ESLint, TypeScript, or other toolchain versions, or when a generator or CLI produces code that conflicts with repository conventions. Checks compatibility, security, and maintenance status before the change and verifies the whole workspace after it."
---

# Dependency Upgrades

Generators and CLIs move faster than this template. Recent examples: the NestJS CLI started
generating ES-module projects while the template expects CommonJS, and the React Native ESLint
preset required ESLint 9 rules while the app pinned ESLint 8.

## Before adding or upgrading

- Prefer the standard library or an existing workspace package. A new dependency needs a reason.
- Check the package is maintained (recent releases, open issue handling), widely used, licensed
  compatibly, and free of known vulnerabilities (`pnpm audit`).
- Read the changelog and migration guide for every major version crossed. Check peer dependencies
  and the minimum Node, Android SDK, and Kotlin versions.
- Keep React Native and all `@react-native/*` packages on the same version.

## Making the change

- Upgrade one ecosystem at a time (for example React Native, then ESLint) in separate commits.
- Use `pnpm --filter <app> add` so the lockfile stays consistent; never edit the lockfile by hand.
- When a generator's output conflicts with the template, align the generated app with the template
  (module type, path aliases, lint config, scripts) rather than the other way round, and record the
  fix in the app's `AGENTS.md`.
- For plugins that lag behind ESLint 9, wrap them with `@eslint/compat` instead of downgrading ESLint.

## Verification

- `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, unit and e2e tests.
- For native changes, build the Android app and launch it on a device.
- Note breaking changes and required actions in the pull request description.
