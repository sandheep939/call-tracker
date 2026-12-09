import { Text, View } from "react-native";

import { Button, ButtonText } from "@/components/ui/button";
import type { CompanyOption } from "@/features/auth/company-choice";

type Props = {
  options: CompanyOption[];
  onSelect: (organizationId: string) => void;
};

export function CompanyPicker({ options, onSelect }: Props) {
  return (
    <View className="gap-3">
      <Text className="text-muted-foreground">
        Which company should this phone report calls to?
      </Text>
      {options.map((company) => (
        <Button
          key={company.id}
          variant="outline"
          onPress={() => onSelect(company.id)}
        >
          <ButtonText className="text-foreground">{company.name}</ButtonText>
        </Button>
      ))}
    </View>
  );
}
