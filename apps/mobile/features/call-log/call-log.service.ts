import { PermissionsAndroid, Platform } from "react-native";

import NativeCallLog from "@/modules/call-log";

import {
  nextCursor,
  parseNativeEntries,
  parseNativeSimCards,
  phoneAccountIdForSim,
  toCallRecord
} from "@/features/call-log/call-log.mapper";
import {
  callLogQuerySchema,
  type CallLogQuery,
  type CallRecord,
  type ParsedSimCard
} from "@/features/call-log/call-log.schema";

export type PermissionResult = "granted" | "denied" | "blocked";

export type CallLogBatch = {
  records: CallRecord[];
  cursor: number;
  hasMore: boolean;
  rejectedCount: number;
};

export class CallLogUnavailableError extends Error {
  constructor() {
    super(
      "Call log access needs the Android development build; it is not available in Expo Go, iOS, or web."
    );
    this.name = "CallLogUnavailableError";
  }
}

export function isCallLogSupported(): boolean {
  return Platform.OS === "android" && NativeCallLog != null;
}

function requireNativeModule() {
  if (!isCallLogSupported() || !NativeCallLog) {
    throw new CallLogUnavailableError();
  }
  return NativeCallLog;
}

/**
 * Asks for the two runtime permissions together. Callers must show their own
 * explanation first and must keep working (e.g. manual entry) on denial, as
 * required by Google Play's sensitive-permission policy.
 */
export async function requestCallLogPermissions(): Promise<PermissionResult> {
  if (Platform.OS !== "android") {
    return "denied";
  }
  const { READ_CALL_LOG, READ_PHONE_STATE } = PermissionsAndroid.PERMISSIONS;
  const result = await PermissionsAndroid.requestMultiple([
    READ_CALL_LOG,
    READ_PHONE_STATE
  ]);
  const statuses = [result[READ_CALL_LOG], result[READ_PHONE_STATE]];
  if (statuses.every((s) => s === PermissionsAndroid.RESULTS.GRANTED)) {
    return "granted";
  }
  if (statuses.includes(PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN)) {
    return "blocked";
  }
  return "denied";
}

export async function getSimCards(): Promise<ParsedSimCard[]> {
  const rows = await requireNativeModule().getSimCards();
  return parseNativeSimCards(rows);
}

/**
 * Reads calls newer than `query.sinceTimestampMs`, oldest first. Repeat with
 * the returned cursor while `hasMore` is true.
 */
export async function readCallsSince(
  query: CallLogQuery,
  sims: readonly ParsedSimCard[]
): Promise<CallLogBatch> {
  const valid = callLogQuerySchema.parse(query);
  const sim =
    valid.simSubscriptionId === null
      ? null
      : sims.find((s) => s.subscriptionId === valid.simSubscriptionId);
  if (sim === undefined) {
    throw new Error("The selected SIM is no longer active.");
  }

  const rows = await requireNativeModule().getCallLogs({
    sinceTimestampMs: valid.sinceTimestampMs,
    limit: valid.limit,
    phoneAccountId: sim === null ? null : phoneAccountIdForSim(sim)
  });
  const { entries, rejectedCount } = parseNativeEntries(rows);
  const hasMore = rows.length >= valid.limit;

  return {
    records: entries.map((entry) => toCallRecord(entry, sims)),
    cursor: nextCursor(valid.sinceTimestampMs, entries, hasMore),
    hasMore,
    rejectedCount
  };
}
