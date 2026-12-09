import type { CallTrackingDatabase } from '@call-tracker/db/call-tracking';

export const DATABASE = Symbol('DATABASE');

/**
 * The production PostgreSQL database (PGlite in tests). Queries live in
 * `@call-tracker/db` so Drizzle's ES-module types stay in one package.
 */
export type AppDatabase = CallTrackingDatabase;
