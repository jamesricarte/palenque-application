import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themeColors } from "@/src/constants/theme";
import CartLoadingSkeleton from "@/src/features/app/cart/components/CartLoadingSkeleton";
import { CartVendorCard } from "@/src/features/app/cart/components/CartVendorCard";
import { RemoveCartItemModal } from "@/src/features/app/cart/components/RemoveCartItemModal";
import { useCart } from "@/src/features/app/cart/useCart";
import { OrderingHeader } from "@/src/features/app/ordering/components/OrderingHeader";

const CartScreen = () => {
  const cart = useCart();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="dark" />
      <OrderingHeader
        compact
        title={cart.cartCount > 0 ? `My Cart (${cart.cartCount})` : "My Cart"}
        onBack={cart.handleBack}
      />
      {cart.loading ? (
        <CartLoadingSkeleton />
      ) : (
        <>
          <FlatList
            className="flex-1"
            contentContainerClassName={
              cart.cartGroups.length === 0 ? "grow" : "px-4 pb-6 pt-5"
            }
            data={cart.cartGroups}
            initialNumToRender={4}
            keyboardShouldPersistTaps="handled"
            keyExtractor={(group) => String(group.vendorId)}
            alwaysBounceVertical
            refreshControl={
              <RefreshControl
                enabled={cart.canRefresh}
                refreshing={cart.refreshing}
                onRefresh={cart.handleRefresh}
                tintColor={themeColors.primary}
                colors={[themeColors.primary]}
              />
            }
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center gap-3 px-8">
                <View className="h-16 w-16 items-center justify-center rounded-full bg-surface">
                  <Ionicons
                    name="bag-outline"
                    size={28}
                    color={themeColors.muted}
                  />
                </View>
                <Text className="text-center text-lg font-bold text-ink">
                  {cart.loadError
                    ? "Couldn’t load your cart"
                    : cart.isLoggedIn
                      ? "Your cart is empty"
                      : "Sign in to see your cart"}
                </Text>
                {!cart.loadError ? (
                  <Text className="text-center font-sans text-base leading-6 text-muted">
                    {cart.isLoggedIn
                      ? "Find something fresh from your local market."
                      : "Sign in to shop from your local vendors."}
                  </Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  className="mt-2 min-h-14 justify-center rounded-lg bg-primary-500 px-5 py-4"
                  onPress={
                    cart.loadError
                      ? cart.handleRefresh
                      : cart.handleBrowseProducts
                  }
                >
                  <Text className="text-lg font-semibold text-white">
                    {cart.loadError
                      ? "Try again"
                      : cart.isLoggedIn
                        ? "Browse products"
                        : "Sign in"}
                  </Text>
                </Pressable>
              </View>
            }
            ListHeaderComponent={
              cart.numSelectableVendors > 1 ? (
                <Text className="mb-3 font-sans text-sm leading-6 text-muted">
                  Choose a vendor to review your order.
                </Text>
              ) : undefined
            }
            renderItem={({ item: group }) => (
              <CartVendorCard
                group={group}
                selected={cart.selectedGroup?.vendorId === group.vendorId}
                isUpdating={cart.pendingItemId !== null}
                onSelect={cart.handleOpenVendorCart}
                onOpen={cart.handleOpenVendorCart}
                onViewVendor={cart.handleViewVendor}
                onViewItem={cart.handleViewItem}
                onChangeQuantity={cart.changeQuantity}
                onRemove={cart.requestRemoval}
              />
            )}
            showsVerticalScrollIndicator={false}
          />
          {cart.cartGroups.length > 0 &&
          (cart.mutationError || cart.loadError) ? (
            <View className="gap-2 border-t border-border bg-white px-4 py-5">
              {cart.mutationError ? (
                <Text
                  accessibilityRole="alert"
                  className="font-sans text-sm text-danger"
                >
                  {cart.mutationError}
                </Text>
              ) : null}
              {cart.loadError ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={cart.handleRefresh}
                  className="py-1"
                >
                  <Text className="text-sm font-semibold text-danger">
                    Cart update unavailable. Try again
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </>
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

export default CartScreen;
