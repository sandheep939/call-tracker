import * as SecureStore from "expo-secure-store";

import { callSyncKeys } from "@/features/call-sync/call-sync.keys";

export type LastSyncSummary = {
  at: string;
  status: "complete" | "more-pending" | "failed";
  uploaded: number;
};

async function readNumber(key: string): Promise<number | null> {
  const value = await SecureStore.getItemAsync(key);
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Small sync state kept on the device, separated per company and device. */
export const callSyncStorage = {
  async getOrCreateInstallationId(): Promise<string> {
    const existing = await SecureStore.getItemAsync(
      callSyncKeys.installationId
    );
    if (existing) return existing;
    const created = crypto.randomUUID();
    await SecureStore.setItemAsync(callSyncKeys.installationId, created);
    return created;
  },

  getDeviceId: (organizationId: string) =>
    SecureStore.getItemAsync(callSyncKeys.deviceId(organizationId)),

  setDeviceId: (organizationId: string, deviceId: string) =>
    SecureStore.setItemAsync(callSyncKeys.deviceId(organizationId), deviceId),

  getCursor: (organizationId: string, deviceId: string) =>
    readNumber(callSyncKeys.cursor(organizationId, deviceId)),

  setCursor: (organizationId: string, deviceId: string, cursor: number) =>
    SecureStore.setItemAsync(
      callSyncKeys.cursor(organizationId, deviceId),
      String(cursor)
    ),

  getTrackedSim: (organizationId: string) =>
    readNumber(callSyncKeys.trackedSim(organizationId)),

  async setTrackedSim(organizationId: string, subscriptionId: number | null) {
    const key = callSyncKeys.trackedSim(organizationId);
    if (subscriptionId === null) {
      await SecureStore.deleteItemAsync(key);
      return;
    }
    await SecureStore.setItemAsync(key, String(subscriptionId));
  },

  async getLastResult(organizationId: string): Promise<LastSyncSummary | null> {
    const value = await SecureStore.getItemAsync(
      callSyncKeys.lastResult(organizationId)
    );
    return value ? (JSON.parse(value) as LastSyncSummary) : null;
  },

  setLastResult: (organizationId: string, summary: LastSyncSummary) =>
    SecureStore.setItemAsync(
      callSyncKeys.lastResult(organizationId),
      JSON.stringify(summary)
    )
};
