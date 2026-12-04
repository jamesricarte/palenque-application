import { themeColors } from "@/src/constants/theme";
import React from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

import { usePublicMarketDetails } from "@/src/features/app/public-markets/usePublicMarketDetails";
import PublicMarketDetailsLoadingSkeleton from "@/src/features/app/public-markets/components/PublicMarketDetailsLoadingSkeleton";

const PublicMarketDetailsScreen = () => {
  const {
    bannerImage,
    bannerTitle,
    handleBack,
    handleOpenProduct,
    handleOpenSearch,
    isMarketMissing,
    loading,
    marketStatus,
    topProducts,
    topVendors,
  } = usePublicMarketDetails();

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />

      <View className="flex-row items-center px-4 pt-2 pb-5 border-b border-white-600 bg-white">
        <Pressable onPress={handleBack} className="mr-3" hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={themeColors.text} />
        </Pressable>

        {/* <Text className="flex-1 text-[22px] font-semibold text-black-500">
          {bannerTitle}
        </Text> */}

        <View className="flex-1">
          <Pressable onPress={handleOpenSearch} className="relative">
            <Ionicons
              className="absolute z-10 transform -translate-y-1/2 left-4 top-1/2"
              name="search"
              size={28}
              color={themeColors.muted}
            />

            <View className="py-3 pr-4 rounded-full pl-14 bg-surface">
              <Text className="font-sans text-base text-white-700">
                Search a product
              </Text>
            </View>
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-4 pb-10"
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <PublicMarketDetailsLoadingSkeleton />
        ) : (
          <>
            <View className="overflow-hidden rounded-lg bg-white border border-white-600">
              <View className="h-48">
                {bannerImage ? (
                  <Image
                    source={{ uri: bannerImage }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="items-center justify-center w-full h-full bg-surface">
                    <Ionicons
                      name="storefront-outline"
                      size={48}
                      color={themeColors.primary}
                    />
                  </View>
                )}
              </View>

              <View className="px-4 py-5">
                <View className="flex-row items-center justify-between">
                  <View className="self-start px-3 py-1 rounded-full bg-primary-500">
                    <Text className="text-xs font-semibold tracking-[1px] text-white">
                      PUBLIC MARKET
                    </Text>
                  </View>

                  {marketStatus ? (
                    <View
                      className={`self-start rounded-full px-3 py-1 ${
                        marketStatus === "open" ? "bg-green-100" : "bg-surface"
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold uppercase ${
                          marketStatus === "open"
                            ? "text-secondary-500"
                            : "text-white-700"
                        }`}
                      >
                        {marketStatus}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text className="mt-4 text-[24px] font-semibold text-brandBlack-500">
                  {bannerTitle}
                </Text>

                <Text className="font-sans mt-2 text-base leading-6 text-white-700">
                  Browse the standout products and trusted vendors inside this
                  market, with a layout that feels like entering a specific
                  public market section.
                </Text>
              </View>
            </View>

            {isMarketMissing ? (
              <View className="items-center px-4 py-12 mt-6 border rounded-lg border-white-600">
                <View className="items-center justify-center w-16 h-16 rounded-full bg-surface">
                  <Ionicons
                    name="alert-circle-outline"
                    size={30}
                    color={themeColors.muted}
                  />
                </View>

                <Text className="mt-4 text-xl font-semibold text-brandBlack-500">
                  Market not found
                </Text>

                <Text className="font-sans mt-2 text-base leading-6 text-center text-white-700">
                  We couldn&apos;t load this public market right now.
                </Text>
              </View>
            ) : (
              <>
                <View className="mt-7">
                  <Text className="text-xl font-semibold text-brandBlack-500">
                    Top Products
                  </Text>

                  {topProducts.length === 0 ? (
                    <View className="items-center px-4 py-10 mt-3 border rounded-lg border-white-600">
                      <Ionicons
                        name="basket-outline"
                        size={30}
                        color={themeColors.muted}
                      />
                      <Text className="font-sans mt-3 text-base text-center text-white-700">
                        No products are featured in this market yet.
                      </Text>
                    </View>
                  ) : (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerClassName="pt-4 pr-6"
                    >
                      <View className="flex-row gap-4">
                        {topProducts.map((product) => (
                          <Pressable
                            key={product.id}
                            onPress={() => handleOpenProduct(product.id)}
                            className="bg-white border rounded-lg border-white-600"
                            style={{ width: 190 }}
                          >
                            <View className="overflow-hidden rounded-t-lg h-28">
                              {product.image ? (
                                <Image
                                  source={{ uri: product.image }}
                                  className="w-full h-full"
                                  resizeMode="cover"
                                />
                              ) : (
                                <View className="items-center justify-center w-full h-full bg-surface">
                                  <Ionicons
                                    name="image-outline"
                                    size={32}
                                    color={themeColors.muted}
                                  />
                                </View>
                              )}
                            </View>

                            <View className="px-4 py-3">
                              <Text
                                className="text-base font-semibold text-brandBlack-500"
                                numberOfLines={1}
                              >
                                {product.name}
                              </Text>

                              <View className="flex-row items-center gap-2 mt-2">
                                {product.vendorAvatar ? (
                                  <Image
                                    source={{ uri: product.vendorAvatar }}
                                    className="w-5 h-5 rounded-full"
                                    resizeMode="cover"
                                  />
                                ) : (
                                  <View className="items-center justify-center w-5 h-5 rounded-full bg-surface">
                                    <Text className="text-[10px] font-semibold text-brandBlack-500">
                                      {product.vendorInitials}
                                    </Text>
                                  </View>
                                )}

                                <Text
                                  className="font-sans flex-1 text-sm text-white-700"
                                  numberOfLines={1}
                                >
                                  {product.vendorName}
                                </Text>
                              </View>

                              <View className="mt-2">
                                <View className="self-start px-2 py-1 bg-secondary-500 rounded-full">
                                  <Text className="font-sans text-xs text-white">
                                    {product.tag}
                                  </Text>
                                </View>
                              </View>

                              <Text className="mt-2 text-base font-semibold text-primary-500">
                                {product.price}
                              </Text>
                            </View>
                          </Pressable>
                        ))}
                      </View>
                    </ScrollView>
                  )}
                </View>

                <View className="mt-7">
                  <Text className="text-xl font-semibold text-brandBlack-500">
                    Vendors in This Market
                  </Text>

                  {topVendors.length === 0 ? (
                    <View className="items-center px-4 py-10 mt-3 border rounded-lg border-white-600">
                      <Ionicons
                        name="storefront-outline"
                        size={30}
                        color={themeColors.muted}
                      />
                      <Text className="font-sans mt-3 text-base text-center text-white-700">
                        No vendors are featured in this market yet.
                      </Text>
                    </View>
                  ) : (
                    <View className="gap-3 mt-4">
                      {topVendors.map((vendor) => (
                        <View
                          key={vendor.id}
                          className="flex-row items-center px-4 py-4 bg-white border rounded-lg border-primary-500"
                        >
                          {vendor.avatar ? (
                            <Image
                              source={{ uri: vendor.avatar }}
                              className="w-12 h-12 rounded-full"
                              resizeMode="cover"
                            />
                          ) : (
                            <View className="items-center justify-center w-12 h-12 rounded-full bg-surface">
                              <Text className="text-sm font-semibold text-brandBlack-500">
                                {vendor.initials}
                              </Text>
                            </View>
                          )}

                          <View className="flex-1 ml-3">
                            <Text className="text-lg font-semibold text-brandBlack-500">
                              {vendor.name}
                            </Text>

                            <Text
                              className="font-sans mt-1 text-sm leading-5 text-white-700"
                              numberOfLines={2}
                            >
                              {vendor.description}
                            </Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default PublicMarketDetailsScreen;
