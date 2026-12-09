import {
  ANDROID_CALL_TYPES,
  callRecordSchema,
  nativeCallLogEntrySchema,
  nativeSimCardSchema,
  type CallRecord,
  type CallType,
  type ParsedCallLogEntry,
  type ParsedSimCard
} from "@/features/call-log/call-log.schema";

export function toCallType(androidType: number): CallType {
  return (
    ANDROID_CALL_TYPES[androidType as keyof typeof ANDROID_CALL_TYPES] ??
    "unknown"
  );
}

/**
 * Parses native rows one by one so a single malformed row is dropped instead
 * of failing the whole batch. Returns the count of rejected rows for metrics
 * (never the row contents, which contain phone numbers).
 */
export function parseNativeEntries(rows: readonly unknown[]): {
  entries: ParsedCallLogEntry[];
  rejectedCount: number;
} {
  const entries: ParsedCallLogEntry[] = [];
  let rejectedCount = 0;
  for (const row of rows) {
    const parsed = nativeCallLogEntrySchema.safeParse(row);
    if (parsed.success) {
      entries.push(parsed.data);
    } else {
      rejectedCount += 1;
    }
  }
  return { entries, rejectedCount };
}

export function parseNativeSimCards(rows: readonly unknown[]): ParsedSimCard[] {
  return rows.flatMap((row) => {
    const parsed = nativeSimCardSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

/**
 * Call-log rows identify the SIM by PHONE_ACCOUNT_ID. On Android 11+ the
 * native module returns the exact id per SIM; on older devices most OEMs use
 * the subscription id as the account id, so fall back to that.
 */
export function phoneAccountIdForSim(sim: ParsedSimCard): string {
  return sim.phoneAccountId ?? String(sim.subscriptionId);
}

export function findSimForAccount(
  sims: readonly ParsedSimCard[],
  phoneAccountId: string | null
): ParsedSimCard | null {
  if (phoneAccountId === null) {
    return null;
  }
  return (
    sims.find((sim) => phoneAccountIdForSim(sim) === phoneAccountId) ?? null
  );
}

export function toCallRecord(
  entry: ParsedCallLogEntry,
  sims: readonly ParsedSimCard[]
): CallRecord {
  return {
    deviceCallId: entry.id,
    phoneNumber: entry.number,
    contactName: entry.cachedName,
    type: toCallType(entry.type),
    startedAt: new Date(entry.timestampMs).toISOString(),
    durationSec: entry.durationSec,
    simSubscriptionId:
      findSimForAccount(sims, entry.phoneAccountId)?.subscriptionId ?? null
  };
}

/**
 * The next sync cursor for the native `DATE > cursor` query.
 *
 * Normally it is the newest timestamp seen. When a batch was cut off by the
 * limit, more rows may share that newest timestamp, so the cursor stops 1 ms
 * short and those rows are read again; the server de-duplicates them by
 * `deviceCallId`. The cursor never moves backwards.
 */
export function nextCursor(
  previousCursorMs: number,
  entries: readonly ParsedCallLogEntry[],
  batchWasFull: boolean
): number {
  const newest = entries.reduce(
    (latest, entry) => Math.max(latest, entry.timestampMs),
    previousCursorMs
  );
  if (!batchWasFull || newest - 1 <= previousCursorMs) {
    return newest;
  }
  return newest - 1;
}

/**
 * Keeps only records the server contract accepts. One out-of-range value
 * (for example a 40-digit number) would otherwise make the server reject the
 * whole batch on every retry and stall sync. Returns a count, never contents.
 */
export function partitionUploadable(records: readonly CallRecord[]): {
  uploadable: CallRecord[];
  rejectedCount: number;
} {
  const uploadable: CallRecord[] = [];
  for (const record of records) {
    if (callRecordSchema.safeParse(record).success) {
      uploadable.push(record);
    }
  }
  return { uploadable, rejectedCount: records.length - uploadable.length };
}
