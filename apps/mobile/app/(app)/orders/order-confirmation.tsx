import { CalendarDays, Check, MapPin, Store } from "lucide-react-native";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themeColors } from "@/src/constants/theme";
import { OrderingHeader } from "@/src/features/app/ordering/components/OrderingHeader";
import { useOrderConfirmation } from "@/src/features/app/orders/useOrderConfirmation";

const OrderConfirmationScreen = () => {
  const confirmation = useOrderConfirmation();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="dark" />
      <OrderingHeader title="Order confirmation" />

      {confirmation.loading ? (
        <View
          className="flex-1 items-center justify-center"
          accessibilityLabel="Loading order confirmation"
        >
          <ActivityIndicator size="large" color={themeColors.primary} />
        </View>
      ) : confirmation.order ? (
        <ScrollView
          className="flex-1"
          contentContainerClassName="gap-6 px-4 py-8"
        >
          <View className="items-center gap-2">
            <View className="mb-3 h-24 w-24 items-center justify-center rounded-full bg-secondary-500/10">
              <View className="h-16 w-16 items-center justify-center rounded-full bg-secondary-500">
                <Check size={36} color={themeColors.white} />
              </View>
            </View>
            <Text className="text-center text-2xl font-bold text-brandBlack-500">
              Order confirmed
            </Text>
            <Text className="max-w-[320px] text-center font-sans text-base leading-6 text-white-700">
              {confirmation.isPickup
                ? "Your vendor will prepare your order for pickup."
                : "Your vendor will prepare your order for delivery."}
            </Text>
          </View>

          <View className="overflow-hidden rounded-lg border border-white-600 bg-white">
            <View className="flex-row items-center justify-between gap-3 bg-surface px-4 py-3">
              <Text className="text-lg font-semibold text-brandBlack-500">
                Order number
              </Text>
              <Text className="flex-shrink text-right text-lg font-semibold text-brandBlack-500">
                #{confirmation.order.orderNumber.replace(/^#/, "")}
              </Text>
            </View>

            <View className="gap-4 p-4">
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-lg bg-secondary-500/10">
                  {confirmation.isPickup ? (
                    <Store size={20} color={themeColors.secondary} />
                  ) : (
                    <MapPin size={20} color={themeColors.secondary} />
                  )}
                </View>
                <View className="flex-1 gap-1">
                  <Text className="text-lg font-semibold text-brandBlack-500">
                    {confirmation.isPickup ? "Pickup" : "Delivery"}
                  </Text>
                  {confirmation.location ? (
                    <Text className="font-sans text-lg leading-6 text-white-700">
                      {confirmation.location}
                    </Text>
                  ) : null}
                  {confirmation.vendorName ? (
                    <Text className="font-sans text-lg leading-6 text-white-700">
                      {confirmation.vendorName}
                    </Text>
                  ) : null}
                </View>
              </View>

              {confirmation.pickupDate ? (
                <View className="flex-row items-center gap-3 border-t border-white-600 pt-3">
                  <CalendarDays size={20} color={themeColors.secondary} />
                  <Text className="flex-1 font-sans text-base text-brandBlack-500">
                    Pickup date · {confirmation.pickupDate}
                    {confirmation.pickupWindow
                      ? ` · ${confirmation.pickupWindow}`
                      : ""}
                  </Text>
                </View>
              ) : null}

              <View className="flex-row items-center justify-between gap-3 border-t border-white-600 pt-3">
                <Text className="font-sans text-lg text-white-700">
                  {confirmation.order.paymentMethodLabel}
                </Text>
                <Text className="text-lg font-semibold text-primary-500">
                  {confirmation.order.totalAmountLabel}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      ) : (
        <View className="flex-1 items-center justify-center gap-2 px-8">
          <Text className="text-center text-lg font-semibold text-brandBlack-500">
            Order details unavailable
          </Text>
          <Text className="text-center font-sans text-lg text-white-700">
            {confirmation.errorMessage}
          </Text>
          <Pressable
            onPress={confirmation.retry}
            className="min-h-11 justify-center"
          >
            <Text className="text-lg font-semibold text-primary-500">
              Try again
            </Text>
          </Pressable>
        </View>
      )}

      <View className="gap-3 border-t border-white-600 bg-white px-4 py-5">
        {confirmation.order ? (
          <Pressable
            className="min-h-14 items-center justify-center rounded-lg bg-primary-500 px-4 py-4"
            accessibilityRole="button"
            onPress={confirmation.viewOrder}
          >
            <Text className="text-lg font-semibold text-white">View order</Text>
          </Pressable>
        ) : null}
        <Pressable
          className="min-h-14 items-center justify-center rounded-lg border border-primary-500 px-4 py-4"
          accessibilityRole="button"
          onPress={confirmation.continueShopping}
        >
          <Text className="text-lg font-semibold text-primary-500">
            Continue shopping
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default OrderConfirmationScreen;
