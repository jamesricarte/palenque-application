import { Ionicons } from "@expo/vector-icons";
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
import { CartFulfillment } from "@/src/features/app/cart/components/CartFulfillment";
import { CheckoutAddressSelector } from "@/src/features/app/checkout/components/CheckoutAddressSelector";
import { CheckoutItems } from "@/src/features/app/checkout/components/CheckoutItems";
import { useCheckout } from "@/src/features/app/checkout/useCheckout";
import { OrderingHeader } from "@/src/features/app/ordering/components/OrderingHeader";
import { OrderingTotals } from "@/src/features/app/ordering/components/OrderingTotals";
import { formatMoney } from "@/src/features/app/ordering/pricing";

const CheckoutScreen = () => {
  const checkout = useCheckout();

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />
      <OrderingHeader
        title="Checkout"
        onBack={checkout.isPlacingOrder ? undefined : checkout.handleBack}
      />

      {checkout.directCheckout ? (
        <View className="px-4 pt-4">
          <CartFulfillment
            fulfillment={checkout.isDelivery ? "delivery" : "pickup"}
            pickupLocation={null}
            onChange={checkout.changeDirectFulfillment}
            disabled={checkout.quoteLoading || checkout.isPlacingOrder}
            showDetails={false}
          />
        </View>
      ) : null}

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
            {checkout.isDelivery ? (
              <CheckoutAddressSelector
                addresses={checkout.addresses}
                selectedAddress={checkout.selectedAddress}
                loading={checkout.addressLoading}
                error={checkout.addressError}
                hasMore={checkout.hasMoreAddresses}
                disabled={checkout.isPlacingOrder}
                onSelectAddress={checkout.selectAddress}
                onAddAddress={checkout.openAddressForm}
                onRetry={checkout.retryAddresses}
                onMore={checkout.loadMoreAddresses}
              />
            ) : (
              <View className="gap-3">
                <Text className="text-[18px] font-semibold text-brandBlack-500">
                  Pickup location
                </Text>
                <View className="flex-row items-start gap-3 rounded-lg border border-white-600 bg-white p-4">
                  <View className="h-10 w-10 items-center justify-center rounded-lg bg-secondary-500/10">
                    <Ionicons
                      name="location-outline"
                      size={20}
                      color={themeColors.secondary}
                    />
                  </View>
                  <View className="flex-1 gap-1">
                    <Text className="text-[18px] font-semibold text-brandBlack-500">
                      {checkout.quote.marketName || checkout.quote.vendorName}
                    </Text>
                    <Text className="font-sans text-sm leading-6 text-white-700">
                      Pick up from {checkout.quote.vendorName} once your order
                      is ready.
                    </Text>
                  </View>
                </View>
              </View>
            )}

            <View className="gap-3">
              <Text className="text-[18px] font-semibold text-brandBlack-500">
                Order summary
              </Text>
              <CheckoutItems quote={checkout.quote} />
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

            <View className="gap-3">
              <Text className="text-[18px] font-semibold text-brandBlack-500">
                Payment
              </Text>
              <View className="flex-row items-center gap-3 rounded-lg border border-white-600 p-4">
                <Ionicons
                  name="cash-outline"
                  size={22}
                  color={themeColors.secondary}
                />
                <Text className="text-base font-medium text-brandBlack-500">
                  {checkout.isDelivery
                    ? "Cash on delivery"
                    : "Pay in cash at pickup"}
                </Text>
              </View>
            </View>
          </ScrollView>

          <View className="gap-3 border-t border-white-600 bg-white px-4 py-5">
            {checkout.isDelivery && !checkout.selectedAddress ? (
              <View className="flex-row items-start gap-2">
                <Ionicons
                  name="alert-circle-outline"
                  size={20}
                  color={themeColors.danger}
                />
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

            <Pressable
              className={`min-h-14 items-center justify-center rounded-lg bg-primary-500 px-4 py-4 ${checkout.canPlaceOrder ? "" : "opacity-50"}`}
              disabled={!checkout.canPlaceOrder || checkout.isPlacingOrder}
              onPress={checkout.handlePlaceOrder}
              accessibilityRole="button"
              accessibilityState={{ busy: checkout.isPlacingOrder }}
            >
              {checkout.isPlacingOrder ? (
                <ActivityIndicator size="small" color={themeColors.white} />
              ) : (
                <Text className="text-lg font-semibold text-white">
                  {checkout.quoteLoading
                    ? "Updating order…"
                    : `Place order · ${formatMoney(checkout.quote.total)}`}
                </Text>
              )}
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaView>
  );
};

export default CheckoutScreen;
