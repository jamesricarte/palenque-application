import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import type { Fulfillment } from "@/src/features/app/ordering/pricing";

const fulfillmentOptions = [
  { type: "pickup", label: "Pickup" },
  { type: "delivery", label: "Delivery" },
] as const;

type CartFulfillmentProps = {
  fulfillment: Fulfillment;
  pickupLocation: string | null;
  onChange: (value: Fulfillment) => void;
  disabled?: boolean;
  showDetails?: boolean;
};

export const CartFulfillment = (props: CartFulfillmentProps) => (
  <View className="gap-2">
    <Text accessibilityRole="header" className="text-lg font-semibold text-ink">
      Fulfillment
    </Text>
    <View className="flex-row rounded-md bg-border p-0.5">
      {fulfillmentOptions.map((option) => (
        <Pressable
          key={option.type}
          accessibilityRole="radio"
          aria-checked={props.fulfillment === option.type}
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
    {props.showDetails !== false ? (
      <View className="flex-row items-center gap-2">
        <Ionicons
          name={
            props.fulfillment === "pickup"
              ? "storefront-outline"
              : "location-outline"
          }
          size={16}
          color={themeColors.muted}
        />
        <Text className="flex-1 font-sans text-sm leading-6 text-muted">
          {props.fulfillment === "pickup"
            ? props.pickupLocation
              ? `Pick up at ${props.pickupLocation}.`
              : "Pick up directly from the vendor."
            : "Choose or add your delivery address at checkout."}
        </Text>
      </View>
    ) : null}
  </View>
);
