import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themeColors } from "@/src/constants/theme";
import BasketLoadingSkeleton from "@/src/features/app/basket/components/BasketLoadingSkeleton";
import { BasketVendorCard } from "@/src/features/app/basket/components/BasketVendorCard";
import { RemoveBasketItemModal } from "@/src/features/app/basket/components/RemoveBasketItemModal";
import { useBasket } from "@/src/features/app/basket/useBasket";
import { OrderingHeader } from "@/src/features/app/ordering/components/OrderingHeader";

const BasketScreen = () => {
  const basket = useBasket();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="dark" />
      <OrderingHeader
        compact
        title={
          basket.basketCount > 0
            ? `My Basket (${basket.basketCount})`
            : "My Basket"
        }
        onBack={basket.handleBack}
      />
      {basket.loading ? (
        <BasketLoadingSkeleton />
      ) : (
        <>
          <FlatList
            className="flex-1"
            contentContainerClassName={
              basket.basketGroups.length === 0 ? "grow" : "px-4 pb-6 pt-4"
            }
            data={basket.basketGroups}
            initialNumToRender={4}
            keyExtractor={(group) => String(group.vendorId)}
            alwaysBounceVertical
            refreshControl={
              <RefreshControl
                enabled={basket.canRefresh}
                refreshing={basket.refreshing}
                onRefresh={basket.handleRefresh}
                tintColor={themeColors.primary}
                colors={[themeColors.primary]}
              />
            }
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center gap-3 px-8">
                <View className="h-16 w-16 items-center justify-center rounded-full bg-surface">
                  <Ionicons
                    name="basket-outline"
                    size={32}
                    color={themeColors.muted}
                  />
                </View>
                <Text className="text-center text-lg font-bold text-ink">
                  {basket.loadError
                    ? "Couldn’t load your basket"
                    : basket.isLoggedIn
                      ? "Your basket is empty"
                      : "Sign in to see your basket"}
                </Text>
                {!basket.loadError ? (
                  <Text className="text-center font-sans text-base leading-6 text-muted">
                    {basket.isLoggedIn
                      ? "Find something fresh from your local market."
                      : "Sign in to shop from your local vendors."}
                  </Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  className="mt-2 min-h-14 justify-center rounded-lg bg-primary-500 px-5 py-4"
                  onPress={
                    basket.loadError
                      ? basket.handleRefresh
                      : basket.handleBrowseProducts
                  }
                >
                  <Text className="text-lg font-semibold text-white">
                    {basket.loadError
                      ? "Try again"
                      : basket.isLoggedIn
                        ? "Browse products"
                        : "Sign in"}
                  </Text>
                </Pressable>
              </View>
            }
            ListHeaderComponent={
              basket.basketGroups.length > 0 ? (
                <Text className="mb-4 font-sans text-sm leading-5 text-muted">
                  Each vendor is a separate basket and order. Check out one at a
                  time.
                </Text>
              ) : undefined
            }
            renderItem={({ item: group }) => (
              <BasketVendorCard
                group={group}
                canCheckout={basket.canCheckout}
                isUpdating={basket.pendingItemId !== null}
                onCheckout={basket.handleCheckout}
                onViewVendor={basket.handleViewVendor}
                onViewItem={basket.handleViewItem}
                onChangeQuantity={basket.changeQuantity}
                onRemove={basket.requestRemoval}
              />
            )}
            showsVerticalScrollIndicator={false}
          />
          {basket.basketGroups.length > 0 &&
          (basket.mutationError || basket.loadError) ? (
            <View className="gap-2 border-t border-border bg-white px-4 py-5">
              {basket.mutationError ? (
                <Text
                  accessibilityRole="alert"
                  className="font-sans text-sm text-danger"
                >
                  {basket.mutationError}
                </Text>
              ) : null}
              {basket.loadError ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={basket.handleRefresh}
                >
                  <Text className="text-sm font-semibold text-danger">
                    Basket update unavailable. Try again
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </>
      )}

      {/* Modals */}
      <RemoveBasketItemModal
        name={basket.removalTarget?.name ?? null}
        onCancel={basket.cancelRemoval}
        onConfirm={basket.confirmRemoval}
      />
    </SafeAreaView>
  );
};

export default BasketScreen;
