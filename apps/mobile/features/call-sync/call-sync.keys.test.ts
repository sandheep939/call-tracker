import { describe, expect, it } from "vitest";

import { callSyncKeys } from "@/features/call-sync/call-sync.keys";

const SECURE_STORE_KEY = /^[A-Za-z0-9._-]+$/;

describe("callSyncKeys", () => {
  it("TEST-SYNCMOB-008 separates cursors per company and device with valid keys", () => {
    const keyA = callSyncKeys.cursor("org_a", "d1");
    const keyB = callSyncKeys.cursor("org_b", "d1");
    const keyOtherDevice = callSyncKeys.cursor("org_a", "d2");

    expect(new Set([keyA, keyB, keyOtherDevice]).size).toBe(3);
    for (const key of [
      keyA,
      keyB,
      callSyncKeys.deviceId("org/a weird"),
      callSyncKeys.trackedSim("org_a"),
      callSyncKeys.installationId
    ]) {
      expect(key).toMatch(SECURE_STORE_KEY);
    }
  });
});
