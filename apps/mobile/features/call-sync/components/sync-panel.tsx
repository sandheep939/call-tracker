import { Text, View } from "react-native";

import { Button, ButtonText } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { describeSyncOutcome } from "@/features/call-sync/sync-outcome-message";
import { useCallSync } from "@/features/call-sync/use-call-sync";

export function SyncPanel() {
  const { isSyncing, outcome, hasError, syncNow } = useCallSync();

  const message = hasError
    ? "Sync failed unexpectedly. Try again."
    : outcome && describeSyncOutcome(outcome);

  return (
    <Card>
      <CardContent className="gap-2 pt-4">
        <View className="flex-row items-center justify-between gap-3">
          <Text className="flex-1 text-sm text-muted-foreground">
            New calls upload automatically every 15 minutes or more.
          </Text>
          <Button size="sm" disabled={isSyncing} onPress={syncNow}>
            <ButtonText>{isSyncing ? "Syncing…" : "Sync now"}</ButtonText>
          </Button>
        </View>
        {message ? (
          <Text
            accessibilityLiveRegion="polite"
            className="text-sm text-foreground"
          >
            {message}
          </Text>
        ) : null}
      </CardContent>
    </Card>
  );
}
