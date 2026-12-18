import { Pressable, Text, TextInput, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import { formatMoney } from "@/src/features/app/ordering/pricing";
import { portionOptions } from "@/src/features/app/products/constants";
import type { PortionChoice } from "@/src/features/app/products/types";

type PortionSelectorProps = {
  choice: PortionChoice;
  customGrams: string;
  portionPrice: number;
  error: string;
  disabled: boolean;
  onSelect: (choice: PortionChoice) => void;
  onChangeGrams: (grams: string) => void;
};

export const PortionSelector = (props: PortionSelectorProps) => (
  <View className="gap-2">
    <View className="flex-row items-center justify-between gap-2">
      <Text
        accessibilityRole="header"
        className="text-lg font-semibold text-ink"
      >
        Portion Size
      </Text>
      <Text className="font-sans text-sm text-muted">Weighed at pickup</Text>
    </View>
    <View className="flex-row rounded-md bg-border p-0.5">
      {portionOptions.map((option) => (
        <Pressable
          key={option.value}
          accessibilityRole="radio"
          aria-checked={props.choice === option.value}
          accessibilityState={{ checked: props.choice === option.value }}
          disabled={props.disabled}
          onPress={() => props.onSelect(option.value)}
          className={`min-h-11 flex-1 items-center justify-center rounded-md px-1 py-1 ${props.choice === option.value ? "bg-white" : ""}`}
        >
          <Text
            className={`text-center text-base font-semibold ${props.choice === option.value ? "text-primary-500" : "text-ink"}`}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
    {props.choice === "custom" ? (
      <View className="flex-row items-center rounded-lg border border-border px-3">
        <TextInput
          accessibilityLabel="Custom portion weight in grams"
          editable={!props.disabled}
          className="min-h-11 flex-1 font-sans text-base text-ink"
          keyboardType="number-pad"
          maxLength={10}
          onChangeText={props.onChangeGrams}
          placeholder="Enter weight"
          placeholderTextColor={themeColors.muted}
          value={props.customGrams}
        />
        <Text className="font-medium text-base text-muted">g</Text>
      </View>
    ) : null}
    {props.error ? (
      <Text accessibilityRole="alert" className="font-sans text-sm text-danger">
        {props.error}
      </Text>
    ) : props.portionPrice > 0 ? (
      <Text className="font-medium text-sm text-muted">
        {formatMoney(props.portionPrice)} per portion
      </Text>
    ) : null}
  </View>
);
