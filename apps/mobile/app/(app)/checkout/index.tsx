import { Ionicons } from "@expo/vector-icons";
import { CircleAlert } from "lucide-react-native";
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
import { FulfillmentSelector } from "@/src/features/app/checkout/components/FulfillmentSelector";
import { CheckoutAddressSelector } from "@/src/features/app/checkout/components/CheckoutAddressSelector";
import { CheckoutPickup } from "@/src/features/app/checkout/components/CheckoutPickup";
import { CheckoutItems } from "@/src/features/app/checkout/components/CheckoutItems";
import { CheckoutPaymentMethod } from "@/src/features/app/checkout/components/CheckoutPaymentMethod";
import { useCheckout } from "@/src/features/app/checkout/useCheckout";
import { OrderingHeader } from "@/src/features/app/ordering/components/OrderingHeader";
import { OrderingTotals } from "@/src/features/app/ordering/components/OrderingTotals";
import { formatMoney } from "@/src/features/app/ordering/pricing";

const CheckoutScreen = () => {
  const checkout = useCheckout();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="dark" />
      <OrderingHeader
        compact
        large
        title="Checkout"
        onBack={checkout.isPlacingOrder ? undefined : checkout.handleBack}
      />

      {checkout.loading ? (
        <View
          className="flex-1 gap-4 px-4 pt-4"
          accessibilityLabel="Loading checkout"
        >
          <View className="h-24 rounded-lg bg-surface" />
          <View className="h-40 rounded-lg bg-surface" />
          <ActivityIndicator className="mt-4" color={themeColors.primary} />
        </View>
      ) : !checkout.quote ? (
        <View className="flex-1 items-center justify-center gap-3 px-8">
          <Ionicons name="basket-outline" size={32} color={themeColors.muted} />
          <Text className="text-center text-base font-semibold text-brandBlack-500">
            Checkout is unavailable
          </Text>
          <Text className="text-center font-sans text-base leading-6 text-white-700">
            {checkout.quoteError}
          </Text>
          <Pressable
            className="min-h-11 justify-center"
            accessibilityRole="button"
            onPress={checkout.refreshOrder}
          >
            <Text className="text-base font-semibold text-primary-500">
              Try again
            </Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView
            className="flex-1"
            contentContainerClassName="gap-5 px-4 pb-6 pt-4"
          >
            <View>
              <FulfillmentSelector
                fulfillment={checkout.isDelivery ? "delivery" : "pickup"}
                onChange={checkout.changeDirectFulfillment}
                disabled={checkout.quoteLoading || checkout.isPlacingOrder}
              />
            </View>
            {checkout.isDelivery ? (
              <CheckoutAddressSelector
                addresses={checkout.addresses}
                selectedAddress={checkout.selectedAddress}
                phone={checkout.phone}
                loading={checkout.addressLoading}
                initialLoading={checkout.addressInitialLoading}
                error={checkout.addressError}
                hasMore={checkout.hasMoreAddresses}
                disabled={checkout.isPlacingOrder}
                onSelectAddress={checkout.selectAddress}
                onAddAddress={checkout.openAddressForm}
                onRetry={checkout.retryAddresses}
                onMore={checkout.loadMoreAddresses}
              />
            ) : (
              <CheckoutPickup
                date={checkout.pickupDate}
                onDateChange={checkout.setPickupDate}
                window={checkout.pickupWindow}
                onWindowChange={checkout.setPickupWindow}
                disabled={checkout.isPlacingOrder}
              />
            )}

            <View className="gap-3">
              <Text className="text-[18px] font-semibold text-ink">
                Order Summary
              </Text>
              <CheckoutItems quote={checkout.quote} />
            </View>

            <CheckoutPaymentMethod isDelivery={checkout.isDelivery} />

            <View className="gap-3">
              <Text className="text-[18px] font-semibold text-ink">
                Order Breakdown
              </Text>
              {checkout.quoteLoading ? (
                <Text
                  accessibilityLiveRegion="polite"
                  className="rounded-lg border border-white-600 p-4 font-sans text-base text-white-700"
                >
                  Updating totals…
                </Text>
              ) : (
                <OrderingTotals
                  subtotal={checkout.quote.subtotal}
                  deliveryFee={checkout.quote.deliveryFee}
                  total={checkout.quote.total}
                  fulfillment={checkout.isDelivery ? "delivery" : "pickup"}
                />
              )}
            </View>
          </ScrollView>

          <View className="gap-3 border-t border-border bg-white px-4 py-5">
            {checkout.isDelivery && !checkout.selectedAddress ? (
              <View className="flex-row items-start gap-2">
                <CircleAlert size={20} color={themeColors.danger} />
                <Text
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  className="flex-1 font-sans text-sm leading-5 text-danger"
                >
                  Add or select a delivery address to place your order.
                </Text>
              </View>
            ) : null}
            {checkout.orderError ? (
              <View className="flex-row flex-wrap items-center gap-x-3">
                <Text
                  accessibilityRole="alert"
                  className="min-w-[170px] flex-1 font-sans text-base text-danger"
                >
                  {checkout.orderError}
                </Text>
                <Pressable
                  className="min-h-11 justify-center"
                  accessibilityRole="button"
                  disabled={checkout.quoteLoading}
                  onPress={checkout.refreshOrder}
                >
                  <Text className="text-[18px] font-semibold text-brandBlack-500">
                    Refresh order
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <View className="flex-row items-center gap-3">
              <View className="gap-0.5">
                <Text className="font-sans text-sm text-muted">
                  Total amount
                </Text>
                <Text className="text-lg font-bold text-ink">
                  {formatMoney(checkout.quote.total)}
                </Text>
              </View>
              <Pressable
                className={`min-h-14 flex-1 items-center justify-center rounded-lg bg-primary-500 px-4 py-4 ${checkout.canPlaceOrder ? "" : "opacity-50"}`}
                disabled={!checkout.canPlaceOrder || checkout.isPlacingOrder}
                onPress={checkout.handlePlaceOrder}
                accessibilityRole="button"
                accessibilityState={{ busy: checkout.isPlacingOrder }}
              >
                {checkout.isPlacingOrder ? (
                  <ActivityIndicator size="small" color={themeColors.white} />
                ) : (
                  <Text className="text-lg font-semibold text-white">
                    {checkout.quoteLoading ? "Updating order…" : "Place Order"}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </>
      )}
    </SafeAreaView>
  );
};

export default CheckoutScreen;
