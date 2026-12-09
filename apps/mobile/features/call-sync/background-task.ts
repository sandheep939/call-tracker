import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";

import { syncCallsNow } from "@/features/call-sync/call-sync.service";

export const CALL_SYNC_TASK = "calltracker.call-sync";

/** Android runs this at most every 15 minutes, when it decides to. */
const MINIMUM_INTERVAL_MINUTES = 15;
const BACKGROUND_MAX_BATCHES = 5;

// Must be defined at module load (imported from the app entry) so the task
// exists when Android starts the app headless to run it.
TaskManager.defineTask(CALL_SYNC_TASK, async () => {
  try {
    const outcome = await syncCallsNow(BACKGROUND_MAX_BATCHES);
    return outcome.status === "failed"
      ? BackgroundTask.BackgroundTaskResult.Failed
      : BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** Idempotent; call after sign-in and after call-log access is granted. */
export async function registerCallSyncTask(): Promise<void> {
  const status = await BackgroundTask.getStatusAsync();
  if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
  if (await TaskManager.isTaskRegisteredAsync(CALL_SYNC_TASK)) return;
  await BackgroundTask.registerTaskAsync(CALL_SYNC_TASK, {
    minimumInterval: MINIMUM_INTERVAL_MINUTES
  });
}

export async function unregisterCallSyncTask(): Promise<void> {
  if (await TaskManager.isTaskRegisteredAsync(CALL_SYNC_TASK)) {
    await BackgroundTask.unregisterTaskAsync(CALL_SYNC_TASK);
  }
}
