import { Banknote } from "lucide-react-native";
import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import { type VendorOrderCard as VendorOrder } from "@/src/features/app/vendor-screens/orders/useVendorOrders";
import type { useVendorOrders } from "@/src/features/app/vendor-screens/orders/useVendorOrders";
import VendorOrderActions from "@/src/features/app/vendor-screens/orders/components/VendorOrderActions";
import OrderProductsToggle from "@/src/features/app/orders/components/OrderProductsToggle";

const statusLabelMap = {
  pending: "New", confirmed: "Confirmed", preparing: "Preparing",
  ready: "Ready",
  picked_up: "Picked up", completed: "Completed", cancelled: "Cancelled",
} as const;

const statusClassNameMap = {
  pending: "bg-secondary-500", confirmed: "bg-secondary-500",
  preparing: "bg-secondary-500", picked_up: "bg-secondary-500", ready: "bg-secondary-500",
  completed: "bg-brandBlack-400", cancelled: "bg-red-500",
} as const;

const VendorOrderCard = ({ order, orderList, onPress }: {
  order: VendorOrder;
  orderList: ReturnType<typeof useVendorOrders>;
  onPress?: () => void;
}) => {
  const [expanded, setExpanded] = useState(false);

  const visibleItems = expanded ? order.orderItems : order.orderItems.slice(0, 3);

  return (
    <View className="p-4 bg-white border rounded-lg border-white-600">
      <Pressable onPress={onPress} disabled={!onPress}>
        {/* Top Row */}
        <View className="flex-row items-start justify-between mb-6">
          <View className="flex-1 pr-3">
            <Text className="mb-1 text-xl font-medium text-brandBlack-500">
              Order #{order.orderNumber}
            </Text>
            <View className="mt-1 flex-row items-center gap-2">
              {order.customerImage ? (
                <Image
                  source={{ uri: order.customerImage }}
                  className="h-8 w-8 rounded-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="h-8 w-8 items-center justify-center rounded-full bg-surface">
                  <Text className="text-[12px] font-semibold text-brandBlack-500">
                    {order.customerInitials}
                  </Text>
                </View>
              )}
              <Text className="flex-1 font-sans text-white-700">
                {order.customerName} ·{" "}
                {order.fulfillment === "pickup" ? "Pickup" : "Delivery"}
              </Text>
            </View>
          </View>

          <View
            className={`px-4 py-[6px] rounded-full ${statusClassNameMap[order.status]}`}
          >
            <Text className="font-sans text-[12px] text-white">
              {statusLabelMap[order.status]}
            </Text>
          </View>
        </View>

        {/* Products */}
        <View className="gap-3 mb-4">
          {visibleItems.map((item) => (
            <View key={item.id} className="flex-row items-center">
              {item.image ? (
                <Image
                  source={{ uri: item.image }}
                  className="w-[52px] h-[52px] rounded-lg"
                  resizeMode="cover"
                />
              ) : (
                <View className="w-[52px] h-[52px] rounded-lg bg-surface" />
              )}

              <View className="flex-1 ml-3">
                <Text className="text-base font-medium text-brandBlack-500">
                  {item.name}
                </Text>
                <Text className="font-sans text-[13px] text-white-700">
                  {item.unit}
                </Text>
                <Text className="font-sans text-base text-primary-500">
                  {item.priceLabel}
                </Text>
              </View>

              <Text className="font-sans text-base text-white-700">
                Qty:{item.quantity}
              </Text>
            </View>
          ))}
        </View>

        {order.orderItems.length > 3 && (
          <OrderProductsToggle
            expanded={expanded}
            onToggle={() => setExpanded((current) => !current)}
          />
        )}

        {/* Total */}
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-lg font-medium text-brandBlack-500">
            Total Amount:
          </Text>
          <Text className="text-lg font-medium text-primary-500">
            {order.totalAmount}
          </Text>
        </View>

        {/* Date and Payment */}
        <View className="mb-5 flex-row flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <Text className="max-w-full text-[15px] font-medium text-white-700">
            {order.createdAt}
          </Text>

          <View className="max-w-full flex-row items-center gap-1">
            <Banknote
              size={24}
              color={themeColors.muted}
              opacity={0.75}
            />
            <Text className="shrink text-[15px] font-medium text-white-700">
              {order.paymentStatus === "paid" ? "Paid" : order.paymentMethod}
            </Text>
          </View>
        </View>
      </Pressable>

      <VendorOrderActions order={order} orderList={orderList} />
    </View>
  );
};

export default VendorOrderCard;
