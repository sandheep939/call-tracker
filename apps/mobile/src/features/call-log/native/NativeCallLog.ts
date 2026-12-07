import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/**
 * Codegen spec for the Android `CallLog` TurboModule.
 *
 * Keep this file free of app imports: React Native codegen parses it to
 * generate `com.mobile.calllog.NativeCallLogSpec`. Values crossing this
 * boundary are untrusted and must be parsed with `call-log.schema.ts`.
 */
export type NativeSimCard = {
  subscriptionId: number;
  slotIndex: number;
  displayName: string;
  carrierName: string;
  phoneAccountId: string | null;
};

export type NativeCallLogEntry = {
  id: string;
  number: string;
  cachedName: string | null;
  type: number;
  timestampMs: number;
  durationSec: number;
  phoneAccountId: string | null;
};

export type NativeCallLogQuery = {
  sinceTimestampMs: number;
  limit: number;
  phoneAccountId: string | null;
};

export interface Spec extends TurboModule {
  getSimCards(): Promise<ReadonlyArray<NativeSimCard>>;
  getCallLogs(
    query: NativeCallLogQuery,
  ): Promise<ReadonlyArray<NativeCallLogEntry>>;
}

// `get` (not `getEnforcing`) so iOS and tests load without the native module.
export default TurboModuleRegistry.get<Spec>('CallLog');
