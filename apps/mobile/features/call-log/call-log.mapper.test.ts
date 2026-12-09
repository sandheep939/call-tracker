import { describe, expect, it } from "vitest";

import {
  findSimForAccount,
  nextCursor,
  partitionUploadable,
  parseNativeEntries,
  parseNativeSimCards,
  toCallRecord,
  toCallType
} from "@/features/call-log/call-log.mapper";
import type {
  ParsedCallLogEntry,
  ParsedSimCard
} from "@/features/call-log/call-log.schema";
import {
  callLogQuerySchema,
  callRecordSchema
} from "@/features/call-log/call-log.schema";

const simA: ParsedSimCard = {
  subscriptionId: 1,
  slotIndex: 0,
  displayName: "Work",
  carrierName: "Carrier A",
  phoneAccountId: "8991000000000000001"
};
const simLegacy: ParsedSimCard = {
  subscriptionId: 2,
  slotIndex: 1,
  displayName: "Personal",
  carrierName: "Carrier B",
  phoneAccountId: null
};

const entry = (overrides: Partial<ParsedCallLogEntry> = {}) => ({
  id: "42",
  number: "+15550100",
  cachedName: null,
  type: 2,
  timestampMs: 1_700_000_000_000,
  durationSec: 65,
  phoneAccountId: "8991000000000000001",
  ...overrides
});

describe("TEST-CALLLOG-001 toCallType", () => {
  it("maps every documented Android call type", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(toCallType)).toEqual([
      "incoming",
      "outgoing",
      "missed",
      "voicemail",
      "rejected",
      "blocked",
      "answered_externally"
    ]);
  });

  it("maps unknown OEM values to unknown", () => {
    expect(toCallType(0)).toBe("unknown");
    expect(toCallType(99)).toBe("unknown");
  });
});

describe("TEST-CALLLOG-002 parseNativeEntries", () => {
  it("keeps valid rows and counts malformed rows without throwing", () => {
    const result = parseNativeEntries([
      entry(),
      { ...entry(), id: "" },
      { ...entry(), timestampMs: -1 },
      null,
      "not-an-object",
      entry({ id: "43" })
    ]);
    expect(result.entries.map((e) => e.id)).toEqual(["42", "43"]);
    expect(result.rejectedCount).toBe(4);
  });

  it("rejects non-integer durations", () => {
    expect(
      parseNativeEntries([entry({ durationSec: 1.5 })]).rejectedCount
    ).toBe(1);
  });
});

describe("TEST-CALLLOG-003 SIM matching", () => {
  it("drops malformed SIM rows", () => {
    expect(parseNativeSimCards([simA, { subscriptionId: "x" }])).toEqual([
      simA
    ]);
  });

  it("matches by native phone account id", () => {
    expect(findSimForAccount([simA, simLegacy], simA.phoneAccountId)).toBe(
      simA
    );
  });

  it("falls back to the subscription id on older Android versions", () => {
    expect(findSimForAccount([simA, simLegacy], "2")).toBe(simLegacy);
  });

  it("returns null for a missing or unknown account", () => {
    expect(findSimForAccount([simA], null)).toBeNull();
    expect(findSimForAccount([simA], "other")).toBeNull();
  });
});

describe("TEST-CALLLOG-004 toCallRecord", () => {
  it("produces a record that satisfies the contract", () => {
    const record = toCallRecord(entry(), [simA]);
    expect(callRecordSchema.parse(record)).toEqual({
      deviceCallId: "42",
      phoneNumber: "+15550100",
      contactName: null,
      type: "outgoing",
      startedAt: "2023-11-14T22:13:20.000Z",
      durationSec: 65,
      simSubscriptionId: 1
    });
  });

  it("leaves the SIM empty when the call cannot be attributed", () => {
    expect(
      toCallRecord(entry({ phoneAccountId: null }), [simA]).simSubscriptionId
    ).toBeNull();
  });
});

describe("TEST-CALLLOG-005 nextCursor", () => {
  it("keeps the previous cursor when nothing new was read", () => {
    expect(nextCursor(100, [], false)).toBe(100);
  });

  it("advances to the newest timestamp after a partial batch", () => {
    expect(
      nextCursor(
        100,
        [entry({ timestampMs: 300 }), entry({ timestampMs: 200 })],
        false
      )
    ).toBe(300);
  });

  it("stops 1 ms short after a full batch so tied rows are re-read", () => {
    expect(nextCursor(100, [entry({ timestampMs: 300 })], true)).toBe(299);
  });

  it("still advances when a full batch shares one timestamp", () => {
    expect(nextCursor(100, [entry({ timestampMs: 101 })], true)).toBe(101);
  });

  it("never moves backwards", () => {
    expect(nextCursor(500, [entry({ timestampMs: 300 })], false)).toBe(500);
  });
});

describe("TEST-CALLLOG-006 callLogQuerySchema", () => {
  it("accepts a valid query", () => {
    expect(
      callLogQuerySchema.safeParse({
        sinceTimestampMs: 0,
        limit: 500,
        simSubscriptionId: null
      }).success
    ).toBe(true);
  });

  it.each([
    { sinceTimestampMs: -1, limit: 10, simSubscriptionId: null },
    { sinceTimestampMs: 0, limit: 0, simSubscriptionId: null },
    { sinceTimestampMs: 0, limit: 501, simSubscriptionId: null },
    { sinceTimestampMs: 0, limit: 10, simSubscriptionId: 1.5 }
  ])("rejects %o", (query) => {
    expect(callLogQuerySchema.safeParse(query).success).toBe(false);
  });
});

describe("TEST-SYNCMOB-017 partitionUploadable", () => {
  it("drops records the server contract would reject and counts them", () => {
    const valid = toCallRecord(entry(), [simA]);
    const longNumber = {
      ...valid,
      deviceCallId: "43",
      phoneNumber: "1".repeat(33)
    };
    const longName = {
      ...valid,
      deviceCallId: "44",
      contactName: "x".repeat(201)
    };

    const result = partitionUploadable([valid, longNumber, longName]);

    expect(result.uploadable).toEqual([valid]);
    expect(result.rejectedCount).toBe(2);
  });
});
