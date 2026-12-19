import { Pressable, Text, View } from "react-native";

import type { Fulfillment } from "@/src/features/app/ordering/pricing";

const fulfillmentOptions = [
  { type: "pickup", label: "Pickup" },
  { type: "delivery", label: "Delivery" },
] as const;

type FulfillmentSelectorProps = {
  fulfillment: Fulfillment;
  onChange: (value: Fulfillment) => void;
  disabled: boolean;
};

export const FulfillmentSelector = (props: FulfillmentSelectorProps) => (
  <View className="gap-2">
    <View className="gap-0.5">
      <Text
        accessibilityRole="header"
        className="text-lg font-semibold text-ink"
      >
        Fulfillment
      </Text>
      <Text className="font-sans text-sm text-muted">
        Choose how you want to receive your order.
      </Text>
    </View>
    <View className="flex-row rounded-md bg-border p-0.5">
      {fulfillmentOptions.map((option) => (
        <Pressable
          key={option.type}
          accessibilityRole="radio"
          accessibilityState={{
            checked: props.fulfillment === option.type,
            disabled: props.disabled,
          }}
          disabled={props.disabled}
          className={`min-h-11 flex-1 items-center justify-center rounded-md px-2 py-1 ${props.fulfillment === option.type ? "bg-white" : ""}`}
          onPress={() => props.onChange(option.type)}
        >
          <Text
            className={`text-base font-semibold ${props.fulfillment === option.type ? "text-primary-500" : "text-ink"}`}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  </View>
);
