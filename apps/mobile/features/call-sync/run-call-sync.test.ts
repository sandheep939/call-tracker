import { describe, expect, it, vi } from "vitest";

import type { CallRecordUpload } from "@call-tracker/entities";

import {
  runCallSync,
  type CallSyncDependencies,
  type ReadBatch
} from "@/features/call-sync/run-call-sync";

const call = (id: string): CallRecordUpload => ({
  deviceCallId: id,
  phoneNumber: "+15550100",
  contactName: null,
  type: "outgoing",
  startedAt: "2026-12-07T09:30:00.000Z",
  durationSec: 10,
  simSubscriptionId: 1
});

function setup(batches: ReadBatch[], start = 1000) {
  const events: string[] = [];
  let index = 0;
  const deps: CallSyncDependencies = {
    loadCursor: vi.fn(async () => start),
    saveCursor: vi.fn(async (cursor: number) => {
      events.push(`save:${cursor}`);
    }),
    readBatch: vi.fn(async () => {
      events.push("read");
      const batch = batches[Math.min(index, batches.length - 1)];
      index += 1;
      return batch;
    }),
    upload: vi.fn(async (records: CallRecordUpload[]) => {
      events.push("upload");
      return { accepted: records.length, duplicates: 0 };
    })
  };
  return { deps, events };
}

describe("runCallSync", () => {
  it("TEST-SYNCMOB-001 does nothing when there are no new calls", async () => {
    const { deps } = setup([{ records: [], cursor: 1000, hasMore: false }]);

    const result = await runCallSync(deps, {
      simSubscriptionId: null,
      maxBatches: 5
    });

    expect(result).toMatchObject({ status: "complete", uploaded: 0 });
    expect(deps.upload).not.toHaveBeenCalled();
    expect(deps.saveCursor).not.toHaveBeenCalled();
  });

  it("TEST-SYNCMOB-002 saves the cursor only after the upload succeeds", async () => {
    const { deps, events } = setup([
      { records: [call("a"), call("b")], cursor: 3000, hasMore: false }
    ]);

    const result = await runCallSync(deps, {
      simSubscriptionId: null,
      maxBatches: 5
    });

    expect(result).toMatchObject({ status: "complete", uploaded: 2 });
    expect(events).toEqual(["read", "upload", "save:3000"]);
  });

  it("TEST-SYNCMOB-003 stops and keeps the cursor when the upload fails", async () => {
    const { deps } = setup([
      { records: [call("a")], cursor: 3000, hasMore: true }
    ]);
    deps.upload = vi.fn(async () => {
      throw new Error("Network Error");
    });

    const result = await runCallSync(deps, {
      simSubscriptionId: null,
      maxBatches: 5
    });

    expect(result).toMatchObject({ status: "failed", reason: "upload" });
    expect(deps.saveCursor).not.toHaveBeenCalled();
    expect(deps.readBatch).toHaveBeenCalledTimes(1);
  });

  it("TEST-SYNCMOB-004 keeps reading while more calls are pending", async () => {
    const { deps, events } = setup(
      [
        { records: [call("a")], cursor: 10, hasMore: true },
        { records: [call("b")], cursor: 20, hasMore: true },
        { records: [call("c")], cursor: 30, hasMore: false }
      ],
      0
    );

    const result = await runCallSync(deps, {
      simSubscriptionId: null,
      maxBatches: 5
    });

    expect(result).toMatchObject({
      status: "complete",
      uploaded: 3,
      batches: 3
    });
    expect(events.filter((e) => e.startsWith("save"))).toEqual([
      "save:10",
      "save:20",
      "save:30"
    ]);
    expect(deps.readBatch).toHaveBeenCalledTimes(3);
  });

  it("TEST-SYNCMOB-005 stops after the batch limit", async () => {
    const { deps } = setup(
      [{ records: [call("a")], cursor: 10, hasMore: true }],
      0
    );
    let cursor = 0;
    deps.readBatch = vi.fn(async () => {
      cursor += 10;
      return { records: [call(`c${cursor}`)], cursor, hasMore: true };
    });

    const result = await runCallSync(deps, {
      simSubscriptionId: null,
      maxBatches: 2
    });

    expect(result).toMatchObject({ status: "more-pending", batches: 2 });
    expect(deps.saveCursor).toHaveBeenCalledTimes(2);
    expect(deps.readBatch).toHaveBeenCalledTimes(2);
  });

  it("TEST-SYNCMOB-006 reports a read failure without uploading", async () => {
    const { deps } = setup([]);
    deps.readBatch = vi.fn(async () => {
      throw new Error("READ_CALL_LOG permission is not granted");
    });

    const result = await runCallSync(deps, {
      simSubscriptionId: null,
      maxBatches: 5
    });

    expect(result).toMatchObject({ status: "failed", reason: "read" });
    expect(deps.upload).not.toHaveBeenCalled();
    expect(deps.saveCursor).not.toHaveBeenCalled();
  });

  it("TEST-SYNCMOB-007 reads only the tracked SIM", async () => {
    const { deps } = setup([{ records: [], cursor: 1000, hasMore: false }]);

    await runCallSync(deps, { simSubscriptionId: 2, maxBatches: 5 });

    expect(deps.readBatch).toHaveBeenCalledWith({
      sinceTimestampMs: 1000,
      simSubscriptionId: 2
    });
  });

  it("TEST-SYNCMOB-018 moves past a batch whose calls were all dropped", async () => {
    const { deps, events } = setup(
      [
        { records: [], cursor: 2000, hasMore: true },
        { records: [call("a")], cursor: 3000, hasMore: false }
      ],
      1000
    );

    const result = await runCallSync(deps, {
      simSubscriptionId: null,
      maxBatches: 5
    });

    expect(result).toMatchObject({ status: "complete", uploaded: 1 });
    expect(events).toEqual([
      "read",
      "save:2000",
      "read",
      "upload",
      "save:3000"
    ]);
  });
});
