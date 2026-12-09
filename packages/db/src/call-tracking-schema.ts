import {
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";

import { organization, user } from "@/auth-schema.js";

/**
 * Production call-tracking tables. Every row carries `organization_id` (the
 * tenant) and every unique key starts with it, so queries are always scoped to
 * one client company. Phone numbers and contact names are stored only as
 * application-level ciphertext plus a keyed hash for matching.
 */
export const callTrackingSchema = pgSchema("call_tracking");
const callTracking = callTrackingSchema;

export const device = callTracking.table(
  "device",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    installationId: uuid("installation_id").notNull(),
    platform: text("platform").notNull(),
    model: text("model"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    lastSyncAt: timestamp("last_sync_at", { withTimezone: true })
  },
  (table) => [
    uniqueIndex("device_company_user_installation_unique").on(
      table.organizationId,
      table.userId,
      table.installationId
    ),
    index("device_organization_id_index").on(table.organizationId)
  ]
);

export const callRecord = callTracking.table(
  "call_record",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    deviceId: uuid("device_id")
      .notNull()
      .references(() => device.id, { onDelete: "cascade" }),
    deviceCallId: text("device_call_id").notNull(),
    phoneNumberCiphertext: text("phone_number_ciphertext").notNull(),
    phoneNumberHash: text("phone_number_hash").notNull(),
    contactNameCiphertext: text("contact_name_ciphertext"),
    callType: text("call_type").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    durationSec: integer("duration_sec").notNull(),
    simSubscriptionId: integer("sim_subscription_id"),
    receivedAt: timestamp("received_at", { withTimezone: true })
      .defaultNow()
      .notNull()
  },
  (table) => [
    uniqueIndex("call_record_company_device_call_unique").on(
      table.organizationId,
      table.deviceId,
      table.deviceCallId
    ),
    index("call_record_company_started_at_index").on(
      table.organizationId,
      table.startedAt
    ),
    index("call_record_company_user_started_at_index").on(
      table.organizationId,
      table.userId,
      table.startedAt
    ),
    index("call_record_company_phone_hash_index").on(
      table.organizationId,
      table.phoneNumberHash
    )
  ]
);

export const callTrackingTables = {
  device,
  callRecord
};
