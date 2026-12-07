import { z } from 'zod';

/**
 * Runtime contracts for values returned by the native `CallLog` module.
 * Native output is treated as untrusted input and parsed before use.
 */
export const nativeSimCardSchema = z.object({
  subscriptionId: z.number().int(),
  slotIndex: z.number().int(),
  displayName: z.string(),
  carrierName: z.string(),
  phoneAccountId: z.string().nullable(),
});

export const nativeCallLogEntrySchema = z.object({
  id: z.string().min(1),
  number: z.string(),
  cachedName: z.string().nullable(),
  type: z.number().int(),
  timestampMs: z.number().int().nonnegative(),
  durationSec: z.number().int().nonnegative(),
  phoneAccountId: z.string().nullable(),
});

export type ParsedSimCard = z.infer<typeof nativeSimCardSchema>;
export type ParsedCallLogEntry = z.infer<typeof nativeCallLogEntrySchema>;

/** Android `CallLog.Calls.TYPE` values. */
export const ANDROID_CALL_TYPES = {
  1: 'incoming',
  2: 'outgoing',
  3: 'missed',
  4: 'voicemail',
  5: 'rejected',
  6: 'blocked',
  7: 'answered_externally',
} as const;

export const callTypeSchema = z.enum([
  'incoming',
  'outgoing',
  'missed',
  'voicemail',
  'rejected',
  'blocked',
  'answered_externally',
  'unknown',
]);

export type CallType = z.infer<typeof callTypeSchema>;

export const callRecordSchema = z.object({
  deviceCallId: z.string().min(1),
  phoneNumber: z.string(),
  contactName: z.string().nullable(),
  type: callTypeSchema,
  startedAt: z.iso.datetime(),
  durationSec: z.number().int().nonnegative(),
  simSubscriptionId: z.number().int().nullable(),
});

export type CallRecord = z.infer<typeof callRecordSchema>;

export const callLogQuerySchema = z.object({
  sinceTimestampMs: z.number().int().nonnegative(),
  limit: z.number().int().min(1).max(500),
  simSubscriptionId: z.number().int().nullable(),
});

export type CallLogQuery = z.infer<typeof callLogQuerySchema>;
