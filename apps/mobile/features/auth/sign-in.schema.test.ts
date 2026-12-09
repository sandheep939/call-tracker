import { describe, expect, it } from "vitest";

import { signInSchema } from "@/features/auth/sign-in.schema";

const errorPaths = (input: unknown) => {
  const result = signInSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.path[0]);
};

describe("signInSchema", () => {
  it("TEST-SYNCMOB-011 requires an email", () => {
    expect(errorPaths({ email: "", password: "correct-horse-1" })).toEqual([
      "email"
    ]);
  });

  it("TEST-SYNCMOB-012 requires at least 8 password characters", () => {
    expect(
      errorPaths({ email: "a@example.test", password: "1234567" })
    ).toEqual(["password"]);
    expect(
      errorPaths({ email: "a@example.test", password: "12345678" })
    ).toEqual([]);
  });

  it("TEST-SYNCMOB-013 rejects a malformed email and trims a padded one", () => {
    expect(
      errorPaths({ email: "alice@", password: "correct-horse-1" })
    ).toEqual(["email"]);
    const parsed = signInSchema.parse({
      email: "  alice@example.test  ",
      password: "correct-horse-1"
    });
    expect(parsed.email).toBe("alice@example.test");
  });
});
