import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { organization } from "better-auth/plugins";
import type { BetterAuthOptions } from "better-auth";

import { authTables } from "@call-tracker/db/auth-schema";

export { fromNodeHeaders, toNodeHandler } from "better-auth/node";

export type AuthServerEnvironment = {
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  AUTH_TRUSTED_ORIGINS: string;
};

export type AuthServerDependencies = {
  database: Parameters<typeof drizzleAdapter>[0];
  environment: AuthServerEnvironment;
};

export type AuthServerOptions = BetterAuthOptions;

const createMonorepoAuthOptions = ({
  database,
  environment
}: AuthServerDependencies) =>
  ({
    appName: "Monorepo Template",
    baseURL: environment.BETTER_AUTH_URL,
    basePath: "/api/auth",
    secret: environment.BETTER_AUTH_SECRET,
    database: drizzleAdapter(database, {
      provider: "pg",
      schema: authTables,
      schemaName: "auth",
      transaction: true
    }),
    trustedOrigins: environment.AUTH_TRUSTED_ORIGINS.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      disableSessionRefresh: false,
      cookieCache: {
        enabled: false
      }
    },
    plugins: [
      // Client companies (tenants): organizations, members with roles, and
      // invitations. The active organization is stored on the session.
      organization(),
      // Lets the Expo app sign in with its own URL scheme and cookie storage.
      expo()
    ]
  }) satisfies BetterAuthOptions;

export const createMonorepoAuth = (dependencies: AuthServerDependencies) =>
  betterAuth(createMonorepoAuthOptions(dependencies));

export type MonorepoAuth = ReturnType<typeof createMonorepoAuth>;

export const createAuthServer = (options: AuthServerOptions) =>
  betterAuth(options);
