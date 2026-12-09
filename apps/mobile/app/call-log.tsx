import { Redirect } from "expo-router";
import { View } from "react-native";

import { Spinner } from "@/components/ui/spinner";
import { CallLogContent } from "@/features/call-log/components/call-log-content";
import { callSyncStorage } from "@/features/call-sync/call-sync.storage";
import { authClient } from "@/lib/auth-client";

/** Requires a signed-in employee with a selected company (UX only; the API enforces access). */
export default function CallLogScreen() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <Spinner />
      </View>
    );
  }

  const organizationId = session?.session.activeOrganizationId;
  if (!organizationId) {
    return <Redirect href="/sign-in" />;
  }

  return (
    <CallLogContent
      key={organizationId}
      simPreference={{
        load: () => callSyncStorage.getTrackedSim(organizationId),
        save: (subscriptionId) =>
          callSyncStorage.setTrackedSim(organizationId, subscriptionId)
      }}
    />
  );
}
