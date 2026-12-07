import { healthApi } from "@call-tracker/api-client";
import type { HealthResponse } from "@call-tracker/entities";

import { createQueryHook } from "@/create-query-hook";

export const useHealth = createQueryHook<HealthResponse>(
  "health",
  healthApi.get
);
