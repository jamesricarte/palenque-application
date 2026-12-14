import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { useHome } from "@/src/features/app/consumer-tabs/home/useHome";
import HomeLoadingSkeleton from "@/src/features/app/consumer-tabs/home/components/HomeLoadingSkeleton";
import NearbyMarketCard from "@/src/features/app/consumer-tabs/home/components/NearbyMarketCard";
import PopularProductCard from "@/src/features/app/consumer-tabs/home/components/PopularProductCard";
import PopularVendorCard from "@/src/features/app/consumer-tabs/home/components/PopularVendorCard";
import { DeliveryAddressSheet } from "@/src/features/app/consumer-tabs/home/components/DeliveryAddressSheet";
import { themeColors } from "@/src/constants/theme";

const HomeScreen = () => {
  const home = useHome();

  return (
    <SafeAreaView
      edges={home.isLoggedIn ? ["top"] : ["top", "bottom"]}
      className="flex-1 bg-white"
    >
      <StatusBar style="dark" />

      <View className="flex-row items-center justify-between gap-3 px-4 py-4 border-b border-white-600">
        <Pressable
          onPress={home.handleOpenDeliveryAddressSheet}
          accessibilityRole="button"
          accessibilityLabel="Choose delivery address"
          className="min-w-0 flex-shrink flex-row items-center gap-2"
        >
          <Ionicons
            name="location-outline"
            size={29}
            color={themeColors.primary}
          />
          <View className="min-w-0 flex-shrink">
            <Text className="font-sans text-sm text-white-700">
              Delivery to
            </Text>
            <View className="mt-1 max-w-full flex-row items-center gap-2 self-start">
              <Text
                className="flex-shrink text-base font-medium text-brandBlack-500"
                numberOfLines={1}
              >
                {home.deliveryLocation}
              </Text>
              <Ionicons
                name="chevron-down"
                size={18}
                color={themeColors.muted}
              />
            </View>
          </View>
        </Pressable>

        <Pressable
          onPress={home.handleOpenCart}
          accessibilityRole="button"
          accessibilityLabel={`Shopping bag, ${home.cartCount} items`}
          className="relative items-center justify-center w-11 h-11 flex-shrink-0"
          hitSlop={8}
        >
          <Ionicons name="bag-outline" size={28} color={themeColors.text} />
          {home.cartCount > 0 && (
            <View className="absolute right-0 items-center justify-center min-w-4 h-4 px-1 rounded-full top-1 bg-danger">
              <Text className="text-[10px] font-medium text-white">
                {home.cartCount > 99 ? "99+" : home.cartCount}
              </Text>
            </View>
          )}
        </Pressable>
      </View>

      <FlatList
        alwaysBounceVertical
        showsVerticalScrollIndicator={false}
        contentContainerClassName="flex-grow pb-6"
        refreshControl={
          <RefreshControl
            enabled={!home.loading && !home.authLoading}
            refreshing={home.refreshing}
            onRefresh={home.handleRefresh}
            colors={[themeColors.primary]}
            tintColor={themeColors.primary}
          />
        }
        data={home.popularItems}
        keyExtractor={(product) => product.id}
        numColumns={2}
        columnWrapperClassName="justify-between px-4"
        onEndReached={home.handleEndReached}
        onEndReachedThreshold={0.35}
        renderItem={({ item: product }) => (
          <PopularProductCard
            product={product}
            onPress={home.handleOpenProduct}
          />
        )}
        ListHeaderComponent={
          <>
            <Pressable
              onPress={home.handleOpenSearch}
              accessibilityRole="button"
              accessibilityLabel="Search market products"
              className="flex-row items-center gap-3 px-4 py-3 mx-4 mt-3 rounded-full bg-surface"
            >
              <Ionicons
                name="search-outline"
                size={24}
                color={themeColors.muted}
              />
              <Text className="font-sans text-base text-white-700">
                Search market products
              </Text>
            </Pressable>

            {home.loading ? (
              <HomeLoadingSkeleton />
            ) : home.hasError ? (
              <View className="items-center px-6 py-16">
                <Ionicons
                  name="cloud-offline-outline"
                  size={40}
                  color={themeColors.muted}
                />
                <Text className="mt-4 text-lg font-semibold text-brandBlack-500">
                  Unable to load the market
                </Text>
                <Text className="mt-2 font-sans text-sm text-center text-white-700">
                  Check your connection and try again.
                </Text>
                <Pressable
                  onPress={() => void home.fetchHomeData()}
                  className="px-6 py-3 mt-5 rounded-lg bg-primary-500"
                  accessibilityRole="button"
                >
                  <Text className="font-medium text-white">Try again</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerClassName="gap-5 px-4 pt-5 pb-4"
                >
                  {home.categories.map((category) => (
                    <Pressable
                      key={category.label}
                      onPress={() => home.handleOpenCategory(category.label)}
                      accessibilityRole="button"
                      className="items-center"
                    >
                      <View className="items-center justify-center w-12 h-12 overflow-hidden border rounded-lg border-primary-500 bg-surface">
                        {category.image ? (
                          <Image
                            source={category.image}
                            className="w-full h-full"
                            resizeMode="cover"
                          />
                        ) : (
                          <Ionicons
                            name="grid-outline"
                            size={24}
                            color={themeColors.primary}
                          />
                        )}
                      </View>
                      <Text className="mt-2 font-medium text-xs text-brandBlack-500">
                        {category.label}
                      </Text>
                    </Pressable>
                  ))}
                  {home.categories.length === 0 && (
                    <Text className="py-3 font-sans text-sm text-white-700">
                      Product categories will appear here.
                    </Text>
                  )}
                </ScrollView>

                <View className="h-2 bg-surface" />

                <View className="py-4">
                  <Text className="px-4 text-lg font-semibold text-brandBlack-500">
                    Nearby Public Markets
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerClassName="gap-3 px-4 pt-3"
                  >
                    {home.nearbyMarkets.map((market) => (
                      <NearbyMarketCard
                        key={market.id}
                        market={market}
                        onPress={home.handleOpenMarket}
                      />
                    ))}
                    {home.nearbyMarkets.length === 0 && (
                      <Text className="py-4 font-sans text-sm text-white-700">
                        No public markets are available yet.
                      </Text>
                    )}
                  </ScrollView>
                </View>

                <View className="h-2 bg-surface" />

                <View className="py-4">
                  <Text className="px-4 text-lg font-semibold text-brandBlack-500">
                    Popular Vendors This Week
                  </Text>
                  {home.vendorsError ? (
                    <View className="px-4 pt-3">
                      <Text className="font-sans text-sm text-white-700">
                        Weekly vendors are unavailable.
                      </Text>
                      <Pressable
                        onPress={home.fetchPopularVendors}
                        accessibilityRole="button"
                        className="self-start py-3"
                      >
                        <Text className="text-sm font-medium text-primary-500">
                          Try again
                        </Text>
                      </Pressable>
                    </View>
                  ) : !home.vendorsReady ? (
                    <View className="flex-row items-center gap-3 px-4 pt-3">
                      <ActivityIndicator
                        size="small"
                        color={themeColors.primary}
                      />
                      <Text className="flex-1 font-sans text-sm text-white-700">
                        Finding this week’s market favorites…
                      </Text>
                    </View>
                  ) : home.popularVendors.length === 0 ? (
                    <View className="px-4 pt-3">
                      <Text className="font-sans text-sm text-white-700">
                        Weekly favorites will appear after the first completed
                        orders.
                      </Text>
                    </View>
                  ) : (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerClassName="gap-3 px-4 pt-3"
                    >
                      {home.popularVendors.map((vendor) => (
                        <PopularVendorCard
                          key={vendor.id}
                          vendor={vendor}
                          onPress={home.handleOpenVendor}
                        />
                      ))}
                    </ScrollView>
                  )}
                </View>

                <View className="h-2 bg-surface" />

                <View className="px-4 pt-4 pb-3">
                  <Text className="text-lg font-semibold text-brandBlack-500">
                    Popular Products Near You
                  </Text>
                </View>
              </>
            )}
          </>
        }
        ListEmptyComponent={
          !home.loading && !home.hasError ? (
            <Text className="px-4 py-6 font-sans text-sm text-white-700">
              Fresh products will appear here when vendors add stock.
            </Text>
          ) : undefined
        }
        ListFooterComponent={
          home.loadingMore ? (
            <ActivityIndicator
              className="py-3"
              color={themeColors.primary}
              accessibilityLabel="Loading more products"
            />
          ) : home.moreProductsError ? (
            <View className="px-4">
              <Text className="mt-2 font-sans text-sm text-danger">
                More products could not be loaded.
              </Text>
              <Pressable
                onPress={home.handleLoadMore}
                accessibilityRole="button"
                className="self-start py-3"
              >
                <Text className="text-sm font-medium text-primary-500">
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : undefined
        }
      />

      {!home.authLoading && !home.isLoggedIn && (
        <View className="flex-row gap-3 px-4 py-3 bg-white border-t border-white-600">
          <Pressable
            onPress={home.handleLogin}
            accessibilityRole="button"
            className="items-center flex-1 py-3 border rounded-lg border-primary-500"
          >
            <Text className="font-medium text-primary-500">Log in</Text>
          </Pressable>
          <Pressable
            onPress={home.handleRegister}
            accessibilityRole="button"
            className="items-center flex-1 py-3 rounded-lg bg-primary-500"
          >
            <Text className="font-medium text-white">Register</Text>
          </Pressable>
        </View>
      )}

      {/* Modals */}
      <DeliveryAddressSheet
        visible={home.addressSheetVisible}
        addresses={home.deliveryAddresses}
        selectedAddressId={home.selectedDeliveryAddressId}
        loading={home.addressesLoading}
        loadingMore={home.addressesLoadingMore}
        hasMore={home.addressesHasMore}
        error={home.addressesError}
        moreError={home.addressesMoreError}
        onClose={home.handleCloseDeliveryAddressSheet}
        onSelect={home.handleSelectDeliveryAddress}
        onAddAddress={home.handleAddDeliveryAddress}
        onRetry={home.handleRetryDeliveryAddresses}
        onMore={home.handleLoadMoreDeliveryAddresses}
      />
    </SafeAreaView>
  );
};

export default HomeScreen;
