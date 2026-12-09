import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";

import { serverEnvSchema } from "#dist/server-env";

const baseConfig = {
  NODE_ENV: "test",
  DATABASE_URL: "postgresql://app:app@localhost:5432/app",
  PORT: 3000,
  ALLOWED_ORIGINS: "http://localhost:5173",
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
  AUTH_TRUSTED_ORIGINS: "http://localhost:5173"
};

// TEST-SYNCENV-001
test("accepts call-data keys that decode to 32 bytes", () => {
  const encryptionKey = randomBytes(32).toString("base64");
  const hashKey = randomBytes(32).toString("base64");

  const parsed = serverEnvSchema.parse({
    ...baseConfig,
    CALL_DATA_ENCRYPTION_KEY: encryptionKey,
    CALL_DATA_HASH_KEY: hashKey
  });

  assert.equal(parsed.CALL_DATA_ENCRYPTION_KEY, encryptionKey);
  assert.equal(parsed.CALL_DATA_HASH_KEY, hashKey);
});

// TEST-SYNCENV-002
test("rejects a call-data encryption key that is not 32 bytes", () => {
  const shortKey = randomBytes(16).toString("base64");

  const result = serverEnvSchema.safeParse({
    ...baseConfig,
    CALL_DATA_ENCRYPTION_KEY: shortKey
  });

  assert.equal(result.success, false);
  assert.deepEqual(result.error.issues[0].path, ["CALL_DATA_ENCRYPTION_KEY"]);
  assert.equal(JSON.stringify(result.error.issues).includes(shortKey), false);
});

// TEST-SYNCENV-003
test("treats empty call-data keys as not set", () => {
  const parsed = serverEnvSchema.parse({
    ...baseConfig,
    CALL_DATA_ENCRYPTION_KEY: "",
    CALL_DATA_HASH_KEY: ""
  });

  assert.equal(parsed.CALL_DATA_ENCRYPTION_KEY, undefined);
  assert.equal(parsed.CALL_DATA_HASH_KEY, undefined);
});
