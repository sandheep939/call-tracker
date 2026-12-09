import { describe, expect, it } from "vitest";

import { describeSyncOutcome } from "@/features/call-sync/sync-outcome-message";

const totals = { duplicates: 0, batches: 1 };

describe("TEST-SYNCMOB-019 describeSyncOutcome", () => {
  it.each([
    [{ status: "complete", uploaded: 0, ...totals }, "No new calls to upload."],
    [{ status: "complete", uploaded: 1, ...totals }, "Uploaded 1 new call."],
    [{ status: "complete", uploaded: 3, ...totals }, "Uploaded 3 new calls."],
    [
      { status: "more-pending", uploaded: 200, ...totals },
      "Uploaded 200 new calls. More calls will follow."
    ],
    [
      { status: "failed", reason: "upload", uploaded: 0, ...totals },
      "Could not reach the server. Calls will be sent on the next sync."
    ],
    [
      { status: "skipped", reason: "signed-out" },
      "Your session ended. Sign in again to sync."
    ]
  ] as const)("describes %o", (outcome, message) => {
    expect(describeSyncOutcome(outcome)).toBe(message);
  });
});
