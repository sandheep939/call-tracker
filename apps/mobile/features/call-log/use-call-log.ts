import { useCallback, useState } from "react";

import type {
  CallRecord,
  ParsedSimCard
} from "@/features/call-log/call-log.schema";
import {
  getSimCards,
  isCallLogSupported,
  readCallsSince,
  requestCallLogPermissions
} from "@/features/call-log/call-log.service";

const PREVIEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const PREVIEW_LIMIT = 200;

export type CallLogStatus =
  | "unsupported"
  | "needs-permission"
  | "blocked"
  | "loading"
  | "ready"
  | "error";

export type SimPreference = {
  load: () => Promise<number | null>;
  save: (subscriptionId: number | null) => Promise<void>;
};

/**
 * Preview of the last 7 days of calls. The chosen SIM is also the one sync
 * uploads, so it is read from and saved to `simPreference`.
 */
export function useCallLog(simPreference: SimPreference) {
  const [status, setStatus] = useState<CallLogStatus>(
    isCallLogSupported() ? "needs-permission" : "unsupported"
  );
  const [sims, setSims] = useState<ParsedSimCard[]>([]);
  const [selectedSim, setSelectedSim] = useState<number | null>(null);
  const [records, setRecords] = useState<CallRecord[]>([]);

  const load = useCallback(
    async (subscriptionId: number | null, knownSims?: ParsedSimCard[]) => {
      setStatus("loading");
      try {
        const activeSims = knownSims ?? (await getSimCards());
        setSims(activeSims);
        const batch = await readCallsSince(
          {
            sinceTimestampMs: Math.max(0, Date.now() - PREVIEW_WINDOW_MS),
            limit: PREVIEW_LIMIT,
            simSubscriptionId: subscriptionId
          },
          activeSims
        );
        // Newest first for display; the native query returns oldest first.
        setRecords([...batch.records].reverse());
        setStatus("ready");
      } catch {
        setStatus("error");
      }
    },
    []
  );

  const grantAndLoad = useCallback(async () => {
    const permission = await requestCallLogPermissions();
    if (permission === "granted") {
      const preferredSim = await simPreference.load();
      setSelectedSim(preferredSim);
      await load(preferredSim);
    } else {
      setStatus(permission === "blocked" ? "blocked" : "needs-permission");
    }
  }, [load, simPreference]);

  const selectSim = useCallback(
    (subscriptionId: number | null) => {
      setSelectedSim(subscriptionId);
      void simPreference.save(subscriptionId);
      load(subscriptionId, sims);
    },
    [load, sims, simPreference]
  );

  return {
    status,
    sims,
    selectedSim,
    records,
    grantAndLoad,
    selectSim,
    reload: () => load(selectedSim, sims)
  };
}
