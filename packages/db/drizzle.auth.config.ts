import { defineConfig } from "drizzle-kit";

import { serverEnv } from "@call-tracker/env/server";

export default defineConfig({
  // Production schema: Better Auth tables and call-tracking tables share one
  // migration history because call-tracking rows reference auth tables.
  schema: ["./src/auth-schema.ts", "./src/call-tracking-schema.ts"],
  out: "./drizzle/auth",
  dialect: "postgresql",
  dbCredentials: {
    url: serverEnv.DATABASE_URL
  }
});
