import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";

import { callRecord, device } from "@/call-tracking-schema.js";
import type { CallTrackingDatabase } from "@/call-tracking-repository.js";

/**
 * Test-only: an in-memory PostgreSQL (PGlite) with the production migration
 * applied. Never import this from application code.
 */
export type TestDatabase = {
  db: CallTrackingDatabase;
  listDevices: () => Promise<(typeof device.$inferSelect)[]>;
  listCallRecords: () => Promise<(typeof callRecord.$inferSelect)[]>;
  close: () => Promise<void>;
};

const migrationsFolder = fileURLToPath(
  new URL("../drizzle/auth", import.meta.url)
);

export async function createMigratedTestDatabase(): Promise<TestDatabase> {
  const client = new PGlite();
  const db = drizzle(client);
  await migrate(db, { migrationsFolder });

  return {
    db,
    listDevices: () => db.select().from(device),
    listCallRecords: () => db.select().from(callRecord),
    close: () => client.close()
  };
}
