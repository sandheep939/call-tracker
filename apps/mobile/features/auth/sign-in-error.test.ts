import { describe, expect, it } from "vitest";

import { describeSignInError } from "@/features/auth/sign-in-error";

describe("TEST-SYNCMOB-020 describeSignInError", () => {
  it("reports wrong credentials without saying which part was wrong", () => {
    expect(describeSignInError({ status: 401 })).toBe(
      "Wrong email or password."
    );
    expect(describeSignInError({ code: "INVALID_EMAIL_OR_PASSWORD" })).toBe(
      "Wrong email or password."
    );
  });

  it("reports other failures as a connection problem", () => {
    expect(describeSignInError({ status: 0 })).toBe(
      "Could not sign in. Check your connection and try again."
    );
    expect(describeSignInError(null)).toBe(
      "Could not sign in. Check your connection and try again."
    );
  });
});
