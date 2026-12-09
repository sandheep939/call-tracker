import { useState } from "react";

import { registerCallSyncTask } from "@/features/call-sync/background-task";
import {
  syncCallsNow,
  type SyncOutcome
} from "@/features/call-sync/call-sync.service";

/** Manual "Sync now" state for the Call log screen. */
export function useCallSync() {
  const [isSyncing, setIsSyncing] = useState(false);
  const [outcome, setOutcome] = useState<SyncOutcome | null>(null);
  const [hasError, setHasError] = useState(false);

  async function syncNow() {
    setIsSyncing(true);
    setHasError(false);
    try {
      setOutcome(await syncCallsNow());
      await registerCallSyncTask();
    } catch {
      setHasError(true);
    } finally {
      setIsSyncing(false);
    }
  }

  return { isSyncing, outcome, hasError, syncNow };
}
