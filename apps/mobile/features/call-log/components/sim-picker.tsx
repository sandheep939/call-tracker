import { View } from "react-native";

import { Button, ButtonText } from "@/components/ui/button";

import type { ParsedSimCard } from "@/features/call-log/call-log.schema";

type Props = {
  sims: readonly ParsedSimCard[];
  selectedSubscriptionId: number | null;
  onSelect: (subscriptionId: number | null) => void;
};

export function SimPicker({ sims, selectedSubscriptionId, onSelect }: Props) {
  const options = [
    { id: null, label: "All SIMs" },
    ...sims.map((sim) => ({
      id: sim.subscriptionId,
      label: `SIM ${sim.slotIndex + 1} · ${sim.displayName || sim.carrierName}`
    }))
  ];

  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map((option) => {
        const selected = option.id === selectedSubscriptionId;
        return (
          <Button
            key={option.id ?? "all"}
            size="sm"
            variant={selected ? "default" : "outline"}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onSelect(option.id)}
          >
            <ButtonText
              className={
                selected ? "text-primary-foreground" : "text-foreground"
              }
            >
              {option.label}
            </ButtonText>
          </Button>
        );
      })}
    </View>
  );
}
