import type {
  CallRecordUpload,
  UploadCallRecordsResponse
} from "@call-tracker/entities";

export type ReadBatch = {
  records: CallRecordUpload[];
  cursor: number;
  hasMore: boolean;
};

export type CallSyncDependencies = {
  loadCursor: () => Promise<number>;
  saveCursor: (cursor: number) => Promise<void>;
  readBatch: (query: {
    sinceTimestampMs: number;
    simSubscriptionId: number | null;
  }) => Promise<ReadBatch>;
  upload: (records: CallRecordUpload[]) => Promise<UploadCallRecordsResponse>;
};

export type CallSyncOptions = {
  simSubscriptionId: number | null;
  maxBatches: number;
};

export type CallSyncResult =
  | {
      status: "complete" | "more-pending";
      uploaded: number;
      duplicates: number;
      batches: number;
    }
  | {
      status: "failed";
      reason: "read" | "upload";
      uploaded: number;
      duplicates: number;
      batches: number;
    };

/**
 * Reads new calls and uploads them batch by batch. The cursor is saved only
 * after the server confirms a batch, so a failure or app kill never skips
 * calls; the server ignores re-sent ones. Bounded by `maxBatches` reads so a
 * background run finishes quickly.
 */
export async function runCallSync(
  deps: CallSyncDependencies,
  options: CallSyncOptions
): Promise<CallSyncResult> {
  let cursor = await deps.loadCursor();
  const totals = { uploaded: 0, duplicates: 0, batches: 0 };

  for (let reads = 0; reads < options.maxBatches; reads += 1) {
    let batch: ReadBatch;
    try {
      batch = await deps.readBatch({
        sinceTimestampMs: cursor,
        simSubscriptionId: options.simSubscriptionId
      });
    } catch {
      return { status: "failed", reason: "read", ...totals };
    }
    if (batch.records.length === 0) {
      // Calls dropped on the device (outside the contract) still move the
      // cursor forward; without saving it, sync would re-read them forever.
      if (batch.cursor <= cursor) {
        return { status: "complete", ...totals };
      }
      cursor = batch.cursor;
      await deps.saveCursor(cursor);
      if (!batch.hasMore) return { status: "complete", ...totals };
      continue;
    }

    try {
      const response = await deps.upload(batch.records);
      totals.uploaded += response.accepted;
      totals.duplicates += response.duplicates;
    } catch {
      return { status: "failed", reason: "upload", ...totals };
    }

    totals.batches += 1;
    cursor = batch.cursor;
    await deps.saveCursor(cursor);
    if (!batch.hasMore) {
      return { status: "complete", ...totals };
    }
  }

  return { status: "more-pending", ...totals };
}
