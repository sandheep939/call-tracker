import { z } from "zod";

/** Maximum call records accepted in one upload request. */
export const CALL_RECORD_BATCH_MAX = 200;

export const callTypeSchema = z.enum([
  "incoming",
  "outgoing",
  "missed",
  "voicemail",
  "rejected",
  "blocked",
  "answered_externally",
  "unknown"
]);

export type CallType = z.infer<typeof callTypeSchema>;

/**
 * One call read from a phone's call log. Phone numbers and contact names are
 * personal data: the API stores them encrypted and never logs them.
 */
export const callRecordUploadSchema = z.object({
  deviceCallId: z.string().min(1).max(64).meta({
    description: "The call log row id on the phone; unique per device.",
    example: "4821"
  }),
  phoneNumber: z.string().max(32).meta({
    description:
      "The number as the phone recorded it. Empty for private calls.",
    example: "+15550100"
  }),
  contactName: z.string().max(200).nullable().meta({
    description: "The contact name cached by the phone, if any.",
    example: null
  }),
  type: callTypeSchema,
  startedAt: z.iso.datetime({ offset: true }).meta({
    description: "When the call started (ISO 8601).",
    example: "2026-12-07T09:30:00.000Z"
  }),
  durationSec: z.number().int().min(0).max(86_400).meta({
    description: "Call length in seconds.",
    example: 65
  }),
  simSubscriptionId: z.number().int().nullable().meta({
    description: "Android subscription id of the SIM that handled the call.",
    example: 1
  })
});

export type CallRecordUpload = z.infer<typeof callRecordUploadSchema>;

export const uploadCallRecordsRequestSchema = z.object({
  deviceId: z.uuid(),
  records: z.array(callRecordUploadSchema).min(1).max(CALL_RECORD_BATCH_MAX)
});

export type UploadCallRecordsRequest = z.infer<
  typeof uploadCallRecordsRequestSchema
>;

export const uploadCallRecordsResponseSchema = z.object({
  accepted: z.number().int().min(0).meta({
    description: "Records stored for the first time.",
    example: 2
  }),
  duplicates: z.number().int().min(0).meta({
    description: "Records already stored earlier, or repeated in this batch.",
    example: 0
  })
});

export type UploadCallRecordsResponse = z.infer<
  typeof uploadCallRecordsResponseSchema
>;
