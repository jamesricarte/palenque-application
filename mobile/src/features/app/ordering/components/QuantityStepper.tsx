import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";

type QuantityStepperProps = {
  quantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
  decreaseDisabled: boolean;
  increaseDisabled: boolean;
  itemName?: string;
};

export const QuantityStepper = (props: QuantityStepperProps) => (
  <View className="flex-row items-center gap-1">
    <Pressable
      accessibilityLabel={
        props.itemName
          ? `Decrease ${props.itemName} quantity`
          : "Decrease quantity"
      }
      accessibilityRole="button"
      accessibilityState={{ disabled: props.decreaseDisabled }}
      disabled={props.decreaseDisabled}
      onPress={props.onDecrease}
      className={`h-11 w-11 items-center justify-center ${props.decreaseDisabled ? "opacity-50" : ""}`}
    >
      <Ionicons
        name="remove-circle-outline"
        size={28}
        color={themeColors.border}
      />
    </Pressable>
    <Text
      accessibilityLabel={`Quantity ${props.quantity}`}
      className="min-w-[36px] text-center text-lg font-semibold text-ink"
    >
      {props.quantity}
    </Text>
    <Pressable
      accessibilityLabel={
        props.itemName
          ? `Increase ${props.itemName} quantity`
          : "Increase quantity"
      }
      accessibilityRole="button"
      accessibilityState={{ disabled: props.increaseDisabled }}
      disabled={props.increaseDisabled}
      onPress={props.onIncrease}
      className={`h-11 w-11 items-center justify-center ${props.increaseDisabled ? "opacity-50" : ""}`}
    >
      <Ionicons
        name="add-circle-outline"
        size={28}
        color={themeColors.primary}
      />
    </Pressable>
  </View>
);
