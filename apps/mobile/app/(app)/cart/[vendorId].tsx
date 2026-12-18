import { StatusBar } from "expo-status-bar";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CartFulfillment } from "@/src/features/app/cart/components/CartFulfillment";
import CartLoadingSkeleton from "@/src/features/app/cart/components/CartLoadingSkeleton";
import { CartVendorCard } from "@/src/features/app/cart/components/CartVendorCard";
import { RemoveCartItemModal } from "@/src/features/app/cart/components/RemoveCartItemModal";
import { useVendorCart } from "@/src/features/app/cart/vendor/useVendorCart";
import { OrderingHeader } from "@/src/features/app/ordering/components/OrderingHeader";
import { OrderingTotals } from "@/src/features/app/ordering/components/OrderingTotals";

const VendorCartScreen = () => {
  const cart = useVendorCart();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="dark" />
      <OrderingHeader compact title="Review order" onBack={cart.handleBack} />

      {cart.loading ? (
        <CartLoadingSkeleton showSummary />
      ) : cart.selectedGroup ? (
        <>
          <ScrollView
            className="flex-1"
            contentContainerClassName="px-4 pb-6 pt-5"
            showsVerticalScrollIndicator={false}
          >
            <CartVendorCard
              group={cart.selectedGroup}
              selected
              isUpdating={cart.pendingItemId !== null}
              onSelect={cart.selectVendor}
              onViewVendor={cart.handleViewVendor}
              onViewItem={cart.handleViewItem}
              onChangeQuantity={cart.changeQuantity}
              onRemove={cart.requestRemoval}
            />
            <View className="gap-6 pt-2">
              <CartFulfillment
                fulfillment={cart.fulfillment}
                onChange={cart.setFulfillment}
                pickupLocation={cart.selectedGroup.vendorMarket}
              />
              <View className="gap-2">
                <Text
                  className="text-lg font-bold text-ink"
                  accessibilityRole="header"
                >
                  Order Summary
                </Text>
                <OrderingTotals
                  subtotal={cart.subtotal}
                  deliveryFee={cart.deliveryFee}
                  total={cart.total}
                  fulfillment={cart.fulfillment}
                />
              </View>
            </View>
          </ScrollView>
          <View className="gap-2 border-t border-border bg-white px-4 py-5">
            {cart.mutationError ? (
              <Text
                className="font-sans text-sm text-danger"
                accessibilityRole="alert"
              >
                {cart.mutationError}
              </Text>
            ) : null}
            {cart.loadError ? (
              <Pressable
                accessibilityRole="button"
                onPress={cart.fetchCart}
                className="min-h-11 justify-center"
              >
                <Text className="text-sm font-semibold text-danger">
                  Cart update unavailable. Try again
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              disabled={!cart.canCheckout}
              accessibilityState={{ disabled: !cart.canCheckout }}
              className={`min-h-14 items-center justify-center rounded-md bg-primary-500 px-4 py-4 ${!cart.canCheckout ? "opacity-60" : ""}`}
              onPress={cart.handleCheckout}
            >
              <Text className="text-lg font-semibold text-white">Checkout</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text className="text-center text-lg font-semibold text-ink">
            {cart.loadError
              ? "Couldn’t load this cart"
              : "This vendor has no items in your cart"}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={cart.loadError ? cart.fetchCart : cart.handleBack}
            className="min-h-14 items-center justify-center rounded-md bg-primary-500 px-5 py-4"
          >
            <Text className="text-lg font-semibold text-white">
              {cart.loadError ? "Try again" : "Back to cart"}
            </Text>
          </Pressable>
        </View>
      )}

      {/* Modals */}
      <RemoveCartItemModal
        name={cart.removalTarget?.name ?? null}
        onCancel={cart.cancelRemoval}
        onConfirm={cart.confirmRemoval}
      />
    </SafeAreaView>
  );
};

export default VendorCartScreen;
