import type { SyncOutcome } from "@/features/call-sync/call-sync.service";

const SKIPPED_MESSAGES = {
  unsupported: "Sync needs the Android development build of this app.",
  "signed-out": "Your session ended. Sign in again to sync.",
  "no-company": "Choose a company before syncing.",
  permission: "Allow call log access to sync calls."
} as const;

const FAILED_MESSAGES = {
  read: "Could not read the call log. Check that access is still allowed.",
  upload: "Could not reach the server. Calls will be sent on the next sync."
} as const;

function uploadedText(count: number): string {
  if (count === 0) return "No new calls to upload.";
  return count === 1 ? "Uploaded 1 new call." : `Uploaded ${count} new calls.`;
}

/** Plain-language result for the Sync panel. */
export function describeSyncOutcome(outcome: SyncOutcome): string {
  if (outcome.status === "skipped") return SKIPPED_MESSAGES[outcome.reason];
  if (outcome.status === "failed") return FAILED_MESSAGES[outcome.reason];
  if (outcome.status === "more-pending") {
    return `${uploadedText(outcome.uploaded)} More calls will follow.`;
  }
  return uploadedText(outcome.uploaded);
}
