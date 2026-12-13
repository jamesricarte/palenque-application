import { VendorOrderBadge } from "@/src/features/app/vendor-tabs/components/VendorOrderBadge";
import React from "react";
import {
  View,
  Text,
  Pressable,
  Image,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

import { themeColors } from "@/src/constants/theme";
import StoreLoadingSkeleton from "@/src/features/app/vendor-tabs/store/components/StoreLoadingSkeleton";
import { useStore } from "@/src/features/app/vendor-tabs/store/useStore";

const MyStoreScreen = () => {
  const store = useStore();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <StatusBar style="dark" />

      <View className="flex-row items-center justify-between bg-white px-4 pt-3 pb-4">
        <Text className="text-2xl font-bold text-ink">My Store</Text>
        <Pressable
          onPress={store.handleOpenOrders}
          className="relative h-11 w-11 items-center justify-center rounded-full bg-surface"
          accessibilityRole="button"
          accessibilityLabel={`Manage orders, ${store.orderCount} orders`}
        >
          <Ionicons name="cube-outline" size={24} color={themeColors.text} />
          <VendorOrderBadge count={store.orderCount} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="py-4 pb-8"
        showsVerticalScrollIndicator={false}
      >
        {store.loading ? (
          <StoreLoadingSkeleton />
        ) : (
          <View className="px-4">
            {store.error ? (
              <View className="mb-4 rounded-lg border border-border bg-white p-4">
                <Text className="font-sans text-sm leading-6 text-danger">
                  {store.error}
                </Text>
                <Pressable
                  onPress={store.retry}
                  disabled={store.refreshing}
                  className="mt-3 min-h-11 flex-row items-center justify-center gap-2 rounded-lg bg-primary-500 px-4 py-3"
                  accessibilityRole="button"
                >
                  {store.refreshing ? (
                    <ActivityIndicator size="small" color={themeColors.white} />
                  ) : null}
                  <Text className="font-semibold text-sm text-white">
                    Retry
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {store.details ? (
              <>
                <View className="rounded-lg border border-border bg-white p-4">
                  <View className="flex-row items-center gap-4">
                    {store.imageUrl ? (
                      <Image
                        source={{ uri: store.imageUrl }}
                        className="h-20 w-20 rounded-lg"
                        resizeMode="cover"
                      />
                    ) : (
                      <View className="h-20 w-20 items-center justify-center rounded-lg bg-primary-50">
                        <Text className="font-semibold text-2xl text-primary-500">
                          {store.initials}
                        </Text>
                      </View>
                    )}
                    <View className="flex-1">
                      <Text className="font-semibold text-xl text-ink">
                        {store.name}
                      </Text>
                      <View className="mt-2 flex-row items-center gap-1 self-start rounded-full bg-secondary-50 px-2 py-1">
                        <Ionicons
                          name="checkmark-circle"
                          size={14}
                          color={themeColors.secondary}
                        />
                        <Text className="font-medium text-xs text-secondary-500">
                          Approved vendor
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View className="mt-4 flex-row items-start gap-2">
                    <Ionicons
                      name="location-outline"
                      size={18}
                      color={themeColors.primary}
                    />
                    <Text className="flex-1 font-medium text-sm leading-5 text-ink">
                      {store.details.marketName}
                    </Text>
                  </View>
                  <Text className="mt-3 font-sans text-sm leading-6 text-muted">
                    {store.details.description}
                  </Text>
                </View>

                <View className="mt-4 flex-row gap-3">
                  <Pressable
                    onPress={store.handleOpenProducts}
                    className="flex-1 rounded-lg border border-border bg-white p-4"
                    accessibilityRole="button"
                    accessibilityLabel={`${store.details.totalProducts} total products. View products`}
                  >
                    <Text className="font-bold text-2xl text-ink">
                      {store.details.totalProducts}
                    </Text>
                    <Text className="mt-1 font-sans text-sm text-muted">
                      Total products
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={store.handleOpenProducts}
                    className="flex-1 rounded-lg border border-border bg-white p-4"
                    accessibilityRole="button"
                    accessibilityLabel={`${store.details.activeProducts} active products. View products`}
                  >
                    <Text className="font-bold text-2xl text-secondary-500">
                      {store.details.activeProducts}
                    </Text>
                    <Text className="mt-1 font-sans text-sm text-muted">
                      Active products
                    </Text>
                  </Pressable>
                </View>

                {store.details.totalProducts === 0 ? (
                  <View className="mt-4 rounded-lg border border-border bg-white p-4">
                    <Text className="font-semibold text-base text-ink">
                      Your first product starts here
                    </Text>
                    <Text className="mt-2 font-sans text-sm leading-6 text-muted">
                      Add a product from My Products to start filling your
                      store.
                    </Text>
                  </View>
                ) : null}

                <View className="mt-6 overflow-hidden rounded-lg border border-border bg-white">
                  <Pressable
                    onPress={store.handleOpenProducts}
                    className="min-h-16 flex-row items-center gap-3 border-b border-border p-4"
                    accessibilityRole="button"
                  >
                    <Ionicons
                      name="basket-outline"
                      size={22}
                      color={themeColors.primary}
                    />
                    <View className="flex-1">
                      <Text className="font-semibold text-base text-ink">
                        My Products
                      </Text>
                      <Text className="mt-1 font-sans text-sm text-muted">
                        Manage your listings
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={themeColors.muted}
                    />
                  </Pressable>
                  <Pressable
                    onPress={store.handleOpenOrders}
                    className="min-h-16 flex-row items-center gap-3 border-b border-border p-4"
                    accessibilityRole="button"
                  >
                    <View className="relative h-8 w-8 items-center justify-center">
                      <Ionicons
                        name="cube-outline"
                        size={22}
                        color={themeColors.primary}
                      />
                      <VendorOrderBadge count={store.orderCount} />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-base text-ink">
                        Manage Orders
                      </Text>
                      <Text className="mt-1 font-sans text-sm text-muted">
                        Review and fulfill purchases
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={themeColors.muted}
                    />
                  </Pressable>
                  <Pressable
                    onPress={store.handleOpenProfile}
                    className="min-h-16 flex-row items-center gap-3 p-4"
                    accessibilityRole="button"
                  >
                    <Ionicons
                      name="person-outline"
                      size={22}
                      color={themeColors.primary}
                    />
                    <View className="flex-1">
                      <Text className="font-semibold text-base text-ink">
                        My Profile
                      </Text>
                      <Text className="mt-1 font-sans text-sm text-muted">
                        View your account details
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={themeColors.muted}
                    />
                  </Pressable>
                </View>
              </>
            ) : null}
          </View>
        )}

        <View className="mx-4 mt-6 rounded-lg border border-border bg-white p-4">
          <Text className="font-semibold text-base text-ink">
            Ready to shop?
          </Text>
          <Text className="mt-2 font-sans text-sm leading-6 text-muted">
            Browse markets and place orders with the same account.
          </Text>
          <Pressable
            onPress={store.handleSwitchToConsumer}
            className="mt-4 min-h-12 flex-row items-center justify-center gap-2 rounded-lg bg-primary-500 px-4 py-3"
            accessibilityRole="button"
            accessibilityLabel="Switch to shopping"
          >
            <Ionicons
              name="swap-horizontal"
              size={20}
              color={themeColors.white}
            />
            <Text className="font-semibold text-base text-white">
              Switch to shopping
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default MyStoreScreen;
