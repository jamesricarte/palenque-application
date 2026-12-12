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
  <View className="gap-3 rounded-lg border border-border bg-white p-4">
    <View className="flex-row justify-between gap-3">
      <Text className="font-sans text-base text-muted">Subtotal</Text>
      <Text className="shrink text-right text-base font-semibold text-ink">
        {formatMoney(props.subtotal)}
      </Text>
    </View>
    {props.fulfillment === "delivery" ? (
      <View className="flex-row justify-between gap-3">
        <Text className="font-sans text-base text-muted">Delivery fee</Text>
        <Text className="shrink text-right text-base font-semibold text-ink">
          {formatMoney(props.deliveryFee)}
        </Text>
      </View>
    ) : null}
    <View className="flex-row justify-between gap-3 border-t border-border pt-2">
      <Text className="text-lg font-semibold text-ink">Total</Text>
      <Text className="shrink text-right text-lg font-bold text-primary-500">
        {formatMoney(props.total)}
      </Text>
    </View>
  </View>
);
