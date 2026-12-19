import { Text, View } from "react-native";

import {
  formatMoney,
  type Fulfillment,
} from "@/src/features/app/ordering/pricing";

type OrderingTotalsProps = {
  subtotal: number;
  deliveryFee: number;
  total: number;
  fulfillment: Fulfillment;
};

export const OrderingTotals = (props: OrderingTotalsProps) => (
  <View className="overflow-hidden rounded-lg border border-border bg-white">
    <View className="gap-3 p-4">
      <View className="flex-row justify-between gap-3">
        <Text className="font-sans text-base text-muted">Subtotal</Text>
        <Text className="text-base font-semibold text-ink">{formatMoney(props.subtotal)}</Text>
      </View>
      <View className="flex-row justify-between gap-3">
        <Text className="font-sans text-base text-muted">
          {props.fulfillment === "delivery" ? "Delivery Fee" : "Pickup Fee"}
        </Text>
        <Text className={props.fulfillment === "pickup" ? "text-base font-semibold text-secondary-500" : "text-base font-semibold text-ink"}>
          {props.fulfillment === "pickup" ? "Free" : formatMoney(props.deliveryFee)}
        </Text>
      </View>
    </View>
    <View className="flex-row items-center justify-between gap-3 border-t border-border p-4">
      <Text className="font-sans text-base text-muted">Total Amount</Text>
      <Text className="text-lg font-bold text-primary-500">
        {formatMoney(props.total)}
      </Text>
    </View>
  </View>
);
