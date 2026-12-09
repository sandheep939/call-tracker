import * as Device from "expo-device";
import { PermissionsAndroid } from "react-native";

import { callSyncApi, type ServiceOptions } from "@call-tracker/api-client";
import { CALL_RECORD_BATCH_MAX } from "@call-tracker/entities";

import { partitionUploadable } from "@/features/call-log/call-log.mapper";
import type { ParsedSimCard } from "@/features/call-log/call-log.schema";
import {
  getSimCards,
  isCallLogSupported,
  readCallsSince
} from "@/features/call-log/call-log.service";
import {
  runCallSync,
  type CallSyncResult
} from "@/features/call-sync/run-call-sync";
import { callSyncStorage } from "@/features/call-sync/call-sync.storage";
import { authClient } from "@/lib/auth-client";
import { clientEnv } from "@/lib/env";

/** On the very first sync, upload calls from the last 30 days. */
const FIRST_SYNC_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export type SyncOutcome =
  | CallSyncResult
  | {
      status: "skipped";
      reason: "unsupported" | "signed-out" | "no-company" | "permission";
    };

async function hasCallLogPermissions(): Promise<boolean> {
  const { READ_CALL_LOG, READ_PHONE_STATE } = PermissionsAndroid.PERMISSIONS;
  const [callLog, phoneState] = await Promise.all([
    PermissionsAndroid.check(READ_CALL_LOG),
    PermissionsAndroid.check(READ_PHONE_STATE)
  ]);
  return callLog && phoneState;
}

async function apiOptions(): Promise<ServiceOptions> {
  return {
    baseURL: clientEnv.EXPO_PUBLIC_API_BASE_URL,
    headers: { Cookie: await authClient.getCookie() }
  };
}

async function ensureDevice(
  organizationId: string,
  options: ServiceOptions
): Promise<string> {
  const stored = await callSyncStorage.getDeviceId(organizationId);
  if (stored) return stored;

  const { deviceId } = await callSyncApi.registerDevice(
    {
      installationId: await callSyncStorage.getOrCreateInstallationId(),
      platform: "android",
      model: Device.modelName?.slice(0, 100) ?? null
    },
    options
  );
  await callSyncStorage.setDeviceId(organizationId, deviceId);
  return deviceId;
}

async function syncForCompany(
  organizationId: string,
  maxBatches: number
): Promise<CallSyncResult> {
  const options = await apiOptions();
  const deviceId = await ensureDevice(organizationId, options);
  const sims: ParsedSimCard[] = await getSimCards();

  return runCallSync(
    {
      loadCursor: async () =>
        (await callSyncStorage.getCursor(organizationId, deviceId)) ??
        Date.now() - FIRST_SYNC_WINDOW_MS,
      saveCursor: (cursor) =>
        callSyncStorage.setCursor(organizationId, deviceId, cursor),
      readBatch: async (query) => {
        const batch = await readCallsSince(
          { ...query, limit: CALL_RECORD_BATCH_MAX },
          sims
        );
        const { uploadable } = partitionUploadable(batch.records);
        return {
          records: uploadable,
          cursor: batch.cursor,
          hasMore: batch.hasMore
        };
      },
      upload: (records) =>
        callSyncApi.uploadCallRecords({ deviceId, records }, options)
    },
    {
      simSubscriptionId: await callSyncStorage.getTrackedSim(organizationId),
      maxBatches
    }
  );
}

/**
 * Uploads new calls for the signed-in employee's active company. Safe to run
 * from the foreground or the background task; never prompts the user.
 */
export async function syncCallsNow(maxBatches = 10): Promise<SyncOutcome> {
  if (!isCallLogSupported())
    return { status: "skipped", reason: "unsupported" };

  const session = await authClient.getSession();
  if (!session.data) return { status: "skipped", reason: "signed-out" };

  const organizationId = session.data.session.activeOrganizationId;
  if (!organizationId) return { status: "skipped", reason: "no-company" };

  if (!(await hasCallLogPermissions())) {
    return { status: "skipped", reason: "permission" };
  }

  const result = await syncForCompany(organizationId, maxBatches);
  await callSyncStorage.setLastResult(organizationId, {
    at: new Date().toISOString(),
    status: result.status,
    uploaded: result.uploaded
  });
  return result;
}
