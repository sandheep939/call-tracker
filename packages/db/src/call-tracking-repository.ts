import { and, eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { callRecord, device } from "@/call-tracking-schema.js";

/**
 * Production call-tracking queries. Each function takes the Drizzle database
 * first and is always scoped by `organizationId` (the tenant).
 */
export type CallTrackingDatabase = PgDatabase<PgQueryResultHKT>;

export type DeviceRegistration = {
  organizationId: string;
  userId: string;
  installationId: string;
  platform: string;
  model: string | null;
};

export type DeviceOwner = {
  organizationId: string;
  userId: string;
};

export type NewCallRecord = typeof callRecord.$inferInsert;

/** Creates the device, or refreshes it when the same installation registers again. */
export async function upsertDevice(
  db: CallTrackingDatabase,
  registration: DeviceRegistration
): Promise<string> {
  const [row] = await db
    .insert(device)
    .values(registration)
    .onConflictDoUpdate({
      target: [device.organizationId, device.userId, device.installationId],
      set: {
        platform: registration.platform,
        model: registration.model,
        lastSeenAt: new Date()
      }
    })
    .returning({ id: device.id });
  return row.id;
}

export async function deviceBelongsTo(
  db: CallTrackingDatabase,
  owner: DeviceOwner,
  deviceId: string
): Promise<boolean> {
  const rows = await db
    .select({ id: device.id })
    .from(device)
    .where(
      and(
        eq(device.id, deviceId),
        eq(device.organizationId, owner.organizationId),
        eq(device.userId, owner.userId)
      )
    )
    .limit(1);
  return rows.length > 0;
}

export async function markDeviceSynced(
  db: CallTrackingDatabase,
  owner: DeviceOwner,
  deviceId: string,
  at: Date
): Promise<void> {
  await db
    .update(device)
    .set({ lastSyncAt: at, lastSeenAt: at })
    .where(
      and(
        eq(device.id, deviceId),
        eq(device.organizationId, owner.organizationId),
        eq(device.userId, owner.userId)
      )
    );
}

/**
 * Inserts call records, skipping rows that already exist for the same
 * company, device, and device call id. Returns how many rows were new.
 */
export async function insertNewCallRecords(
  db: CallTrackingDatabase,
  rows: NewCallRecord[]
): Promise<number> {
  const inserted = await db
    .insert(callRecord)
    .values(rows)
    .onConflictDoNothing({
      target: [
        callRecord.organizationId,
        callRecord.deviceId,
        callRecord.deviceCallId
      ]
    })
    .returning({ id: callRecord.id });
  return inserted.length;
}
