import { requireOptionalNativeModule } from "expo";

/**
 * Local Expo module `CallLog` (Android only, see android/). Values returned
 * here are untrusted and are parsed in features/call-log/call-log.schema.ts.
 */
export type NativeCallLogQuery = {
  sinceTimestampMs: number;
  limit: number;
  phoneAccountId: string | null;
};

export type CallLogNativeModule = {
  getSimCards(): Promise<unknown[]>;
  getCallLogs(query: NativeCallLogQuery): Promise<unknown[]>;
};

// Optional so iOS, web, Expo Go and tests load without the native module.
export default requireOptionalNativeModule<CallLogNativeModule>("CallLog");
