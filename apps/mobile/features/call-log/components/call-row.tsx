import { Text, View } from "react-native";

import type { CallRecord, CallType } from "@/features/call-log/call-log.schema";

const TYPE_LABELS: Record<CallType, string> = {
  incoming: "Incoming",
  outgoing: "Outgoing",
  missed: "Missed",
  voicemail: "Voicemail",
  rejected: "Rejected",
  blocked: "Blocked",
  answered_externally: "Answered elsewhere",
  unknown: "Unknown"
};

function formatDuration(totalSec: number): string {
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

type Props = {
  record: CallRecord;
};

export function CallRow({ record }: Props) {
  return (
    <View className="flex-row items-center justify-between border-b border-border py-3">
      <View className="flex-1 pr-3">
        <Text className="font-semibold text-foreground" numberOfLines={1}>
          {record.contactName ?? (record.phoneNumber || "Private number")}
        </Text>
        <Text className="text-sm text-muted-foreground">
          {TYPE_LABELS[record.type]} ·{" "}
          {new Date(record.startedAt).toLocaleString()}
        </Text>
      </View>
      <Text className="text-sm text-muted-foreground">
        {formatDuration(record.durationSec)}
      </Text>
    </View>
  );
}
