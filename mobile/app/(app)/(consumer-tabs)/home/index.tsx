import React from "react";
import {
  ActivityIndicator,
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
import { themeColors } from "@/src/constants/theme";

const HomeScreen = () => {
  const home = useHome();

  return (
    <SafeAreaView
      edges={home.isLoggedIn ? ["top"] : ["top", "bottom"]}
      className="flex-1 bg-white"
    >
      <StatusBar style="dark" />

      <View className="flex-row items-center justify-between px-4 py-4 border-b border-white-600">
        <Pressable
          onPress={home.handleRefreshLocation}
          accessibilityRole="button"
          accessibilityLabel="Refresh current delivery location"
          className="flex-row items-center flex-1 gap-2 pr-3"
        >
          <Ionicons
            name="location-outline"
            size={29}
            color={themeColors.primary}
          />
          <View className="flex-1">
            <Text className="font-sans text-sm text-white-700">
              Delivery to
            </Text>
            <Text
              className="mt-1 text-base font-medium text-brandBlack-500"
              numberOfLines={1}
            >
              {home.deliveryLocation}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={home.handleOpenCart}
          accessibilityRole="button"
          accessibilityLabel={`Shopping bag, ${home.cartCount} items`}
          className="relative items-center justify-center w-11 h-11"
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

      <ScrollView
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
      >
        <Pressable
          onPress={home.handleOpenSearch}
          accessibilityRole="button"
          accessibilityLabel="Search market products"
          className="flex-row items-center gap-3 px-4 py-3 mx-4 mt-3 rounded-full bg-surface"
        >
          <Ionicons
            name="search-outline"
            size={24}
            color={themeColors.primary}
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
                  <Pressable
                    key={market.id}
                    onPress={() => home.handleOpenMarket(market.id)}
                    accessibilityRole="button"
                    className="w-60 overflow-hidden bg-white border rounded-lg border-white-600"
                  >
                    {market.image ? (
                      <Image
                        source={market.image}
                        className="w-full h-24"
                        resizeMode="cover"
                      />
                    ) : (
                      <View className="items-center justify-center h-24 bg-surface">
                        <Ionicons
                          name="storefront-outline"
                          size={30}
                          color={themeColors.muted}
                        />
                      </View>
                    )}
                    <View className="p-3">
                      <Text
                        className="text-sm font-medium text-brandBlack-500"
                        numberOfLines={1}
                      >
                        {market.name}
                      </Text>
                      <Text className="mt-1 font-sans text-xs text-white-700">
                        {market.address}
                      </Text>
                      <Text className="mt-3 text-xs font-medium text-secondary-500">
                        {market.vendorCount} partnered{" "}
                        {market.vendorCount === 1 ? "vendor" : "vendors"}
                      </Text>
                    </View>
                  </Pressable>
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
                  <ActivityIndicator size="small" color={themeColors.primary} />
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
                    <Pressable
                      key={vendor.id}
                      onPress={() => home.handleOpenVendor(vendor.id)}
                      accessibilityRole="button"
                      className="flex-row items-center gap-3 p-1.5 pr-4 border rounded-md border-primary-500"
                    >
                      {vendor.image ? (
                        <Image
                          source={vendor.image}
                          className="w-12 h-12 rounded-md"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="items-center justify-center w-12 h-12 rounded-md bg-primary-50">
                          <Text className="font-semibold text-primary-500">
                            {vendor.initials}
                          </Text>
                        </View>
                      )}
                      <View className="max-w-40">
                        <Text
                          className="text-sm font-medium text-brandBlack-500"
                          numberOfLines={1}
                        >
                          {vendor.name}
                        </Text>
                        <Text className="mt-1 font-sans text-xs text-white-700">
                          {vendor.category}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>

            <View className="h-2 bg-surface" />

            <View className="px-4 pt-4">
              <Text className="text-lg font-semibold text-brandBlack-500">
                Popular Products Near You
              </Text>
              <View className="flex-row flex-wrap justify-between mt-3">
                {home.popularItems.map((product) => (
                  <Pressable
                    key={product.id}
                    onPress={() => home.handleOpenProduct(product.id)}
                    accessibilityRole="button"
                    className="w-[48.5%] mb-3 overflow-hidden bg-white border rounded-lg border-white-600"
                  >
                    {product.image ? (
                      <Image
                        source={product.image}
                        className="w-full aspect-[2/1]"
                        resizeMode="cover"
                      />
                    ) : (
                      <View className="items-center justify-center w-full aspect-[2/1] bg-surface">
                        <Ionicons
                          name="image-outline"
                          size={28}
                          color={themeColors.muted}
                        />
                      </View>
                    )}
                    <View className="px-2.5 pt-3 pb-4">
                      <View className="flex-row items-start justify-between gap-1">
                        <Text
                          className="flex-1 text-sm font-medium text-brandBlack-500"
                          numberOfLines={2}
                        >
                          {product.name}
                        </Text>
                        <View className="px-1.5 py-1 rounded-full bg-secondary-500">
                          <Text className="text-[6px] font-medium text-white">
                            Available
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row items-center gap-1 mt-1">
                        {product.vendorAvatar ? (
                          <Image
                            source={product.vendorAvatar}
                            className="w-4 h-4 rounded-sm"
                          />
                        ) : (
                          <View className="items-center justify-center w-4 h-4 rounded-sm bg-surface">
                            <Text className="text-[7px] font-medium text-white-700">
                              {product.vendorInitials}
                            </Text>
                          </View>
                        )}
                        <Text
                          className="flex-1 font-sans text-xs text-white-700"
                          numberOfLines={1}
                        >
                          {product.vendor}
                        </Text>
                      </View>
                      <Text
                        className="mt-3 text-base font-semibold text-primary-500"
                        adjustsFontSizeToFit
                        numberOfLines={1}
                      >
                        {product.price}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
              {home.popularItems.length === 0 && (
                <Text className="py-6 font-sans text-sm text-white-700">
                  Fresh products will appear here when vendors add stock.
                </Text>
              )}
              {home.moreProductsError && (
                <Text className="mt-2 font-sans text-sm text-danger">
                  More products could not be loaded. Please try again.
                </Text>
              )}
              {home.hasMoreProducts && (
                <Pressable
                  onPress={home.handleLoadMore}
                  disabled={home.loadingMore || home.refreshing}
                  accessibilityRole="button"
                  className="items-center py-3 mt-2 border rounded-lg border-primary-500"
                >
                  {home.loadingMore ? (
                    <ActivityIndicator color={themeColors.primary} />
                  ) : (
                    <Text className="font-medium text-primary-500">
                      See more products
                    </Text>
                  )}
                </Pressable>
              )}
            </View>
          </>
        )}
      </ScrollView>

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
    </SafeAreaView>
  );
};

export default HomeScreen;
