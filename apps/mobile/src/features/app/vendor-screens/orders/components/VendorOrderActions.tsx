import { Pressable, Text, View } from "react-native";

import FindingRider from "@/src/features/app/vendor-screens/orders/components/FindingRider";
import type { VendorOrderCard, useVendorOrders } from "@/src/features/app/vendor-screens/orders/useVendorOrders";

const VendorOrderActions = ({ order, orderList }: {
  order: VendorOrderCard;
  orderList: ReturnType<typeof useVendorOrders>;
}) => {
  const isProcessing = orderList.processingOrderId !== null;

  if (order.status === "ready" && order.fulfillment === "delivery") {
    if (order.deliveryAssigned === null) return <Text className="py-3 font-sans text-sm text-white-700">Could not load rider status. Pull down to refresh.</Text>;

    return order.deliveryAssigned ? <Text className="py-3 font-sans text-sm text-secondary-600">Rider assigned · awaiting pickup</Text> : <FindingRider />;
  }

  if (order.status === "picked_up") return <Text className="py-3 font-sans text-sm text-secondary-600">Rider picked up · delivery in progress</Text>;

  if (order.status === "completed" || order.status === "cancelled") return null;

  if (order.status === "pending") {
    return (
      <View className="flex-row gap-3">
        <Pressable disabled={isProcessing} onPress={() => orderList.openConfirmation(order.id, "confirmed")} className="flex-1 items-center rounded-lg bg-primary-500 py-3">
          <Text className="text-base font-semibold text-white">Accept Order</Text>
        </Pressable>
        <Pressable disabled={isProcessing} onPress={() => orderList.openConfirmation(order.id, "cancelled")} className="flex-1 items-center rounded-lg border border-white-600 bg-white py-3">
          <Text className="font-sans text-base text-brandBlack-500">Decline Order</Text>
        </Pressable>
      </View>
    );
  }

  if (order.status === "ready") {
    return (
      <View className="gap-3">
        {order.paymentStatus !== "paid" && (
          <Pressable
            disabled={isProcessing}
            onPress={() => orderList.openConfirmation(order.id, "paid")}
            className="items-center rounded-lg border border-white-600 bg-white py-3"
          >
            <Text className="font-sans text-base text-brandBlack-500">Mark paid</Text>
          </Pressable>
        )}
        <Pressable
          disabled={isProcessing}
          onPress={() => orderList.openConfirmation(order.id, "completed")}
          className="items-center rounded-lg bg-primary-500 py-3"
        >
          <Text className="text-base font-semibold text-white">Complete pickup</Text>
        </Pressable>
      </View>
    );
  }

  const preparing = order.status === "confirmed";

  return (
    <Pressable
      disabled={isProcessing}
      onPress={() => orderList.openConfirmation(order.id, preparing ? "preparing" : "ready")}
      className="items-center rounded-lg bg-primary-500 py-3"
    >
      <Text className="text-base font-semibold text-white">
        {preparing ? "Start Preparing" : "Done Preparing"}
      </Text>
    </Pressable>
  );
};

export default VendorOrderActions;
