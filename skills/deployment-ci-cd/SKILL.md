---
name: deployment-ci-cd
description: "Use when creating or changing CI pipelines, Dockerfiles, compose files, infrastructure-as-code, environment configuration, secrets wiring, deployment scripts, or the Android release build and signing. Keeps builds reproducible, secrets out of the repository, workloads network-isolated, and releases promotable from staging to production."
---

# Deployment and CI/CD

## CI pipeline

- Run on every pull request: `pnpm install --frozen-lockfile`, lint, typecheck, unit tests, API e2e
  tests against a throwaway Postgres, `pnpm skills:check`, and a dependency vulnerability audit.
- Cache the pnpm store and Turborepo outputs; never cache secrets or `.env` files.
- Main-branch builds produce immutable, versioned artifacts (container image tags and Android
  build numbers) that are promoted, not rebuilt, between environments.

## Containers

- Multi-stage Dockerfiles with `pnpm deploy --filter <app>` to ship only production dependencies.
- Run as a non-root user with a read-only filesystem where possible; include a health check.
- Pin base images by digest and rebuild regularly for security patches.

## Secrets and configuration

- No secrets in the repository, images, build logs, or client bundles. Load them at runtime from the
  cloud secret manager; CI uses OIDC federation instead of long-lived keys.
- Configuration is validated at startup through `packages/env`; the app refuses to start with
  missing or invalid values.
- Separate credentials per environment, scoped to least privilege.

## Infrastructure

- Public traffic reaches only the load balancer or API gateway over TLS. The API, workers, Postgres,
  and Redis run in private subnets with security groups that allow only required ports.
- Storage, databases, and backups are encrypted at rest; backups are restore-tested.
- Infrastructure is defined as code and reviewed like application code.

## Android release

- Release builds are signed in CI with a keystore held in the secret manager (or Play App Signing);
  the keystore never enters the repository.
- Build an AAB for Play or an APK for MDM, run the release checklist in `play-policy-compliance`, and
  stage rollouts.

## Deployment

- Deploy to staging first, run smoke tests, then promote the same artifact to production.
- Apply database migrations as a separate, gated step (see `db-migrations`).
- Every deployment can be rolled back to the previous artifact.
