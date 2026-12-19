import { Minus, Plus } from "lucide-react-native";

import { themeColors } from "@/src/constants/theme";
import { Pressable, Text, View } from "react-native";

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
      className="h-11 w-11 items-center justify-center"
    >
      <View className="h-7 w-7 items-center justify-center rounded-md bg-border">
        <Minus size={17} color={themeColors.muted} />
      </View>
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
      className="h-11 w-11 items-center justify-center"
    >
      <View
        className={`h-7 w-7 items-center justify-center rounded-md bg-primary-500 ${props.increaseDisabled ? "opacity-50" : ""}`}
      >
        <Plus size={18} color={themeColors.white} />
      </View>
    </Pressable>
  </View>
);
