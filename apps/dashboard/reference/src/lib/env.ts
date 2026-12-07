import { createWebEnv } from "@call-tracker/env/web";

export const clientEnv = createWebEnv(
  import.meta.env as Record<string, string>
);
