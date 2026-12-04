import React from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

import { useVendorDetails } from "@/src/features/app/vendors/useVendorDetails";
import { themeColors } from "@/src/constants/theme";
import Skeleton from "@/src/components/ui/skeleton/Skeleton";

const VendorDetailsScreen = () => {
  const details = useVendorDetails();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center gap-3 px-4 py-4 border-b border-white-600">
        <Pressable
          onPress={details.handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={12}
        >
          <Ionicons name="arrow-back" size={24} color={themeColors.text} />
        </Pressable>
        <Text className="text-lg font-semibold text-brandBlack-500">
          Meet your vendor
        </Text>
      </View>
      <ScrollView contentContainerClassName="px-4 pt-5 pb-8">
        {details.loading ? (
          <View className="gap-4">
            <Skeleton width="100%" height={110} borderRadius={8} />
            <Skeleton width="100%" height={200} borderRadius={8} />
          </View>
        ) : details.error ? (
          <View className="items-center py-16">
            <Text className="text-lg font-semibold text-brandBlack-500">
              Unable to load this vendor
            </Text>
            <Pressable
              onPress={details.fetchVendor}
              className="px-5 py-3 mt-4 rounded-lg bg-primary-500"
            >
              <Text className="font-medium text-white">Try again</Text>
            </Pressable>
          </View>
        ) : !details.vendor ? (
          <Text className="py-16 font-sans text-center text-white-700">
            This vendor is no longer available.
          </Text>
        ) : (
          <>
            <View className="flex-row items-center gap-4">
              {details.vendor.image ? (
                <Image
                  source={{ uri: details.vendor.image }}
                  className="w-20 h-20 rounded-lg"
                />
              ) : (
                <View className="items-center justify-center w-20 h-20 rounded-lg bg-primary-50">
                  <Text className="text-2xl font-semibold text-primary-500">
                    {details.vendor.initials}
                  </Text>
                </View>
              )}
              <View className="flex-1">
                <Text className="text-xl font-semibold text-brandBlack-500">
                  {details.vendor.name}
                </Text>
                <Text className="mt-1 font-sans text-sm text-white-700">
                  {details.vendor.market}
                </Text>
              </View>
            </View>
            <Text className="mt-4 font-sans text-sm leading-6 text-white-700">
              {details.vendor.description}
            </Text>
            <Text className="mt-6 text-lg font-semibold text-brandBlack-500">
              Fresh from this vendor
            </Text>
            <View className="flex-row flex-wrap justify-between mt-3">
              {details.products.map((product) => (
                <Pressable
                  key={product.id}
                  onPress={() => details.handleOpenProduct(product.id)}
                  className="w-[48.5%] mb-3 overflow-hidden border rounded-lg border-white-600"
                >
                  {product.image ? (
                    <Image
                      source={{ uri: product.image }}
                      className="w-full aspect-[2/1]"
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
                  <View className="p-3">
                    <Text
                      className="text-sm font-medium text-brandBlack-500"
                      numberOfLines={2}
                    >
                      {product.name}
                    </Text>
                    <Text className="mt-1 font-sans text-xs text-white-700">
                      {product.category}
                    </Text>
                    <Text
                      className="mt-3 text-base font-semibold text-primary-500"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {product.price}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
            {details.products.length === 0 && (
              <Text className="py-6 font-sans text-sm text-white-700">
                This vendor is restocking. Check back soon.
              </Text>
            )}
            {details.moreProductsError && (
              <Text className="mt-2 font-sans text-sm text-danger">
                More products could not be loaded. Please try again.
              </Text>
            )}
            {details.hasMore && (
              <Pressable
                onPress={details.handleLoadMore}
                disabled={details.loadingMore}
                className="items-center py-3 border rounded-lg border-primary-500"
              >
                {details.loadingMore ? (
                  <ActivityIndicator color={themeColors.primary} />
                ) : (
                  <Text className="font-medium text-primary-500">
                    See more products
                  </Text>
                )}
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default VendorDetailsScreen;
