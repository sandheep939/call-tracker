import { FlatList, Linking, Text, View } from "react-native";

import { Button, ButtonText } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { CallRow } from "@/features/call-log/components/call-row";
import { SimPicker } from "@/features/call-log/components/sim-picker";
import {
  useCallLog,
  type SimPreference
} from "@/features/call-log/use-call-log";
import { SyncPanel } from "@/features/call-sync/components/sync-panel";

function Message({ title, body }: { title: string; body: string }) {
  return (
    <CardHeader>
      <Text className="text-lg font-bold text-foreground">{title}</Text>
      <Text className="text-muted-foreground">{body}</Text>
    </CardHeader>
  );
}

type Props = { simPreference: SimPreference };

export function CallLogContent({ simPreference }: Props) {
  const {
    status,
    sims,
    selectedSim,
    records,
    grantAndLoad,
    selectSim,
    reload
  } = useCallLog(simPreference);

  if (status === "unsupported") {
    return (
      <View className="flex-1 bg-background p-6">
        <Card>
          <Message
            title="Not available here"
            body="Call history can only be read in the Android development build of this app. Expo Go, iOS and web cannot load the call-log module."
          />
        </Card>
      </View>
    );
  }

  if (status === "needs-permission" || status === "blocked") {
    const blocked = status === "blocked";
    return (
      <View className="flex-1 bg-background p-6">
        <Card>
          <Message
            title="Allow call log access"
            body="Your employer uses this app to report work calls. We read the call history and SIM details only for the SIM you choose, and never record audio. You can keep using the app without granting access."
          />
          <CardContent>
            <Button
              onPress={blocked ? () => Linking.openSettings() : grantAndLoad}
            >
              <ButtonText>
                {blocked ? "Open app settings" : "Allow access"}
              </ButtonText>
            </Button>
          </CardContent>
        </Card>
      </View>
    );
  }

  return (
    <View className="flex-1 gap-4 bg-background p-4">
      <SyncPanel />
      <SimPicker
        sims={sims}
        selectedSubscriptionId={selectedSim}
        onSelect={selectSim}
      />
      {status === "loading" && <Spinner />}
      {status === "error" && (
        <Card>
          <Message
            title="Could not read calls"
            body="Check that permissions are still granted, then try again."
          />
          <CardContent>
            <Button variant="outline" onPress={reload}>
              <ButtonText className="text-foreground">Try again</ButtonText>
            </Button>
          </CardContent>
        </Card>
      )}
      {status === "ready" && (
        <FlatList
          data={records}
          keyExtractor={(record) => record.deviceCallId}
          renderItem={({ item }) => <CallRow record={item} />}
          ListEmptyComponent={
            <Text className="text-muted-foreground">
              No calls in the last 7 days.
            </Text>
          }
        />
      )}
    </View>
  );
}
