import VendorOrderConfirmationModal from "@/src/features/app/vendor-screens/orders/components/VendorOrderConfirmationModal";
import { ArrowLeft } from "lucide-react-native";
import { ActivityIndicator, Image, RefreshControl, ScrollView, Text, View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { themeColors } from "@/src/constants/theme";
import { useVendorOrderDetails } from "@/src/features/app/vendor-screens/orders/useVendorOrderDetails";
import VendorOrderRiderDetails from "@/src/features/app/vendor-screens/orders/components/VendorOrderRiderDetails";
import VendorOrderActions from "@/src/features/app/vendor-screens/orders/components/VendorOrderActions";
import {
  withVendorAccess,
  type VendorAccessScreenProps,
} from "@/src/features/app/vendor-tabs/components/withVendorAccess";

const VendorOrderDetailsScreen = ({
  accessLoading,
}: VendorAccessScreenProps) => {
  const details = useVendorOrderDetails(accessLoading);

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />
      <View className="flex-row items-center border-b border-white-600 bg-white px-4 pb-5 pt-2">
        <Pressable accessibilityRole="button" className="mr-3" hitSlop={10} onPress={details.orderList.handleBack}>
          <ArrowLeft size={24} color={themeColors.text} />
        </Pressable>
        <Text className="text-xl font-bold text-brandBlack-500">Order Details</Text>
      </View>
      {details.orderList.loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={themeColors.primary} size="large" />
        </View>
      ) : details.order ? (
        <ScrollView contentContainerClassName="gap-4 px-4 py-4" refreshControl={
          <RefreshControl refreshing={details.orderList.refreshing} onRefresh={details.orderList.handleRefresh} tintColor={themeColors.primary} />
        }>
          <View className="gap-2 rounded-lg border border-white-600 bg-white p-4">
            <Text className="text-xl font-semibold text-brandBlack-500">Order Information</Text>
            <Text className="text-lg font-medium text-brandBlack-500">Order #{details.order.orderNumber}</Text>
            <Text className="font-sans text-base text-white-700">{details.order.createdAt}</Text>
            <Text className="font-sans text-base text-secondary-600">Status: {details.order.status === "pending" ? "New" : details.order.status}</Text>
          </View>
          <View className="gap-2 rounded-lg border border-white-600 bg-white p-4">
            <Text className="text-xl font-semibold text-brandBlack-500">{details.order.fulfillment === "pickup" ? "Pickup information" : "Delivery information"}</Text>
            <Text className="font-sans text-base text-brandBlack-500">{details.order.customerName}</Text>
            {details.order.deliveryAddress ? <Text className="font-sans text-base text-brandBlack-500">{details.order.deliveryAddress}</Text> : null}
            {details.order.fulfillment === "delivery" && details.order.customerPhone && (
              <Text className="font-sans text-base text-brandBlack-500">
                Mobile number · {details.order.customerPhone}
              </Text>
            )}
            {details.order.fulfillment === "pickup" && details.order.pickupMarket ? <Text className="font-sans text-base text-brandBlack-500">{details.order.pickupMarket}</Text> : null}
            {details.order.fulfillment === "pickup" && (
              <View className="gap-2">
                <Text className="font-sans text-base text-white-700">
                  Pickup date · {details.order.pickupDate || "Not scheduled"}
                </Text>
                <Text className="font-sans text-base text-white-700">
                  Pickup window · {details.order.pickupWindow || "Not scheduled"}
                </Text>
                {details.order.status === "completed" && (
                  <Text className="font-medium text-base text-brandBlack-500">
                    Customer picked up · {details.order.actualPickupAt || "Time not recorded"}
                  </Text>
                )}
              </View>
            )}
            <Text className="font-sans text-sm text-white-700">
              {details.order.paymentMethod} · {details.order.paymentStatus === "paid" ? "Paid" : "Payment pending"}
            </Text>
          </View>
          {details.order.delivery?.rider_id ? (
            <VendorOrderRiderDetails delivery={details.order.delivery} />
          ) : null}
          {details.order.fulfillment === "delivery" && details.order.deliveryAssigned === null &&
            details.order.status !== "ready" && (
              <Text accessibilityRole="alert" className="font-sans text-sm text-white-700">
                Could not load delivery details. Pull down to refresh.
              </Text>
            )}
          <View className="gap-4 rounded-lg border border-white-600 bg-white p-4">
            <Text className="text-xl font-semibold text-brandBlack-500">Order Summary</Text>
            {details.order.orderItems.map((item) => (
              <View key={item.id} className="flex-row items-center">
                {item.image ? (
                  <Image source={{ uri: item.image }} className="h-[52px] w-[52px] rounded-lg" resizeMode="cover" />
                ) : (
                  <View className="h-[52px] w-[52px] rounded-lg bg-surface" />
                )}
                <View className="ml-3 flex-1">
                  <Text className="font-sans text-base text-brandBlack-500">{item.name}</Text>
                  <Text className="font-sans text-[13px] text-white-700">{item.unit}</Text>
                  <Text className="mt-1 font-sans text-base text-primary-500">{item.priceLabel}</Text>
                </View>
                <Text className="font-sans text-base text-brandBlack-500">Qty:{item.quantity}</Text>
              </View>
            ))}
            <View className="flex-row justify-between border-t border-white-600 pt-3">
              <Text className="text-lg font-medium text-brandBlack-500">Subtotal</Text>
              <Text className="text-lg font-medium text-primary-500">{details.order.totalAmount}</Text>
            </View>
            {details.order.fulfillment === "delivery" && (
              <View className="flex-row justify-between">
                <Text className="font-sans text-base text-brandBlack-500">Delivery fee</Text>
                <Text className="font-sans text-base text-primary-500">{details.order.deliveryFee}</Text>
              </View>
            )}
            <View className="flex-row justify-between">
              <Text className="text-lg font-semibold text-brandBlack-500">Total</Text>
              <Text className="text-lg font-semibold text-primary-500">{details.order.payableTotal}</Text>
            </View>
          </View>
          <VendorOrderActions order={details.order} orderList={details.orderList} />
        </ScrollView>
      ) : (
        <View className="gap-3 p-4">
          <Text className="font-sans text-base text-white-700">{details.orderList.loadError ? "Could not load this order." : "Order not found."}</Text>
          <Pressable onPress={details.orderList.handleRefresh}><Text className="font-medium text-primary-500">Try again</Text></Pressable>
        </View>
      )}

      {/* Modals */}
      {details.orderList.confirmation && (
        <VendorOrderConfirmationModal
          action={details.orderList.confirmation.action}
          alreadyPaid={details.orderList.confirmation.alreadyPaid}
          busy={details.orderList.processingOrderId !== null}
          error={details.orderList.actionError}
          onClose={details.orderList.closeConfirmation}
          onConfirm={details.orderList.confirmOrderAction}
        />
      )}
    </SafeAreaView>
  );
};

export default withVendorAccess(VendorOrderDetailsScreen);
