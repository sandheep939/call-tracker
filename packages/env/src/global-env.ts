import { z } from "zod";

const KEY_BYTE_LENGTH = 32;

/**
 * A base64 secret that must decode to exactly 32 bytes. Optional so tooling
 * that only needs the database URL keeps working; features that need it fail
 * closed at startup when it is missing. Never give it a default value.
 */
const base64Key32 = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z
    .string()
    .regex(/^[A-Za-z0-9+/]+={0,2}$/, { message: "Must be base64." })
    .refine(
      (value) => Buffer.from(value, "base64").length === KEY_BYTE_LENGTH,
      { message: `Must be base64 that decodes to ${KEY_BYTE_LENGTH} bytes.` }
    )
    .optional()
);

export const globalEnv = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  WEB_PUBLIC_APP_URL: z.string().default("http://localhost:5173"),
  WEB_PUBLIC_API_BASE_URL: z.string().url().default("http://localhost:3001"),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
  NEXT_PUBLIC_API_BASE_URL: z.string().url().default("http://localhost:3001"),
  EXPO_PUBLIC_APP_URL: z.string().default("http://localhost:8081"),
  EXPO_PUBLIC_API_BASE_URL: z.string().url().default("http://localhost:3001"),
  RN_PUBLIC_APP_URL: z.string().default("http://localhost:8081"),
  RN_PUBLIC_API_BASE_URL: z.string().url().default("http://localhost:3001"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32)
    .default("change-me-local-only-012345678901234567890123456789012345678901"),
  AUTH_TRUSTED_ORIGINS: z
    .string()
    .default(
      "http://localhost:5173,http://localhost:8081,expo://,calltracker://"
    ),
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://app:app@localhost:5432/app"),
  CALL_DATA_ENCRYPTION_KEY: base64Key32,
  CALL_DATA_HASH_KEY: base64Key32,
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  POSTGRES_DB: z.string().min(1).default("app"),
  POSTGRES_USER: z.string().min(1).default("app"),
  POSTGRES_PASSWORD: z.string().min(1).default("app"),
  POSTGRES_PORT: z.coerce.number().int().positive().default(5432),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  PGADMIN_DEFAULT_EMAIL: z.string().email().default("admin@example.test"),
  PGADMIN_DEFAULT_PASSWORD: z.string().min(1).default("admin"),
  PGADMIN_PORT: z.coerce.number().int().positive().default(5050),
  OPEN_DESIGN_PORT: z.coerce.number().int().positive().default(7456),
  OD_API_TOKEN: z.string().min(1).default("change-me"),
  OPENPANEL_DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://openpanel:openpanel@localhost:5433/openpanel"),
  OPENPANEL_REDIS_URL: z.string().min(1).default("redis://localhost:6380"),
  OPENPANEL_CLICKHOUSE_URL: z
    .string()
    .url()
    .default("http://localhost:8123/openpanel"),
  OPENPANEL_ENCRYPTION_KEY: z.string().min(1).default("change-me"),
  OPENPANEL_API_PORT: z.coerce.number().int().positive().default(3333),
  OPENPANEL_DASHBOARD_PORT: z.coerce.number().int().positive().default(3002),
  PORT: z.coerce.number().int().positive().default(3000),
  ALLOWED_ORIGINS: z.string().default("http://localhost:5173"),
  REFERENCE_PORT: z.coerce.number().int().positive().default(3001),
  REFERENCE_ALLOWED_ORIGINS: z.string().default("http://localhost:5173")
});
