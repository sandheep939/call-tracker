import { rootApi } from "@call-tracker/api-client";
import type { RootApiResponse } from "@call-tracker/entities";

import { createQueryHook } from "@/create-query-hook";

export const useRootApi = createQueryHook<RootApiResponse>(
  "root-api",
  rootApi.get
);
