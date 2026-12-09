import * as SecureStore from "expo-secure-store";

import { createExpoAuthClient } from "@call-tracker/auth/expo";

import { clientEnv } from "@/lib/env";

/**
 * Better Auth client for the employee app. Sessions are kept in the device's
 * secure storage; `authClient.getCookie()` gives the cookie for API calls.
 */
export const authClient = createExpoAuthClient({
  baseURL: clientEnv.EXPO_PUBLIC_API_BASE_URL,
  scheme: "calltracker",
  storagePrefix: "calltracker",
  storage: SecureStore
});
