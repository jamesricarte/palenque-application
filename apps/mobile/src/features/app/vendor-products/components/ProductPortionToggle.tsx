import { Switch, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";

type ProductPortionToggleProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled: boolean;
};

export const ProductPortionToggle = ({
  value,
  onValueChange,
  disabled,
}: ProductPortionToggleProps) => (
  <View className="flex-row items-center gap-4 rounded-lg border border-border bg-white p-4">
    <View className="flex-1">
      <Text className="text-base font-semibold text-ink">
        Allow portion sizes
      </Text>
      <Text className="mt-1 font-sans text-sm leading-5 text-muted">
        Customers can choose a weight in grams. The price follows the weight.
      </Text>
    </View>
    <Switch
      accessibilityLabel="Allow portion sizes"
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: themeColors.border, true: themeColors.secondary }}
      ios_backgroundColor={themeColors.border}
      thumbColor={themeColors.white}
    />
  </View>
);
