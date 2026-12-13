import { VendorOrderBadge } from "@/src/features/app/vendor-tabs/components/VendorOrderBadge";
import { themeColors } from "@/src/constants/theme";
import React from "react";
import {
  View,
  Text,
  Pressable,
  RefreshControl,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import HomeLoadingSkeleton from "@/src/features/app/vendor-tabs/home/components/HomeLoadingSkeleton";
import { useHome } from "@/src/features/app/vendor-tabs/home/useHome";

const HomeScreen = () => {
  const home = useHome();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <StatusBar style="dark" />

      <ScrollView
        alwaysBounceVertical
        className="flex-1"
        contentContainerClassName="flex-grow pt-3 pb-28"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            enabled={home.canRefresh}
            refreshing={home.refreshing}
            onRefresh={home.handleRefresh}
            colors={[themeColors.primary]}
            tintColor={themeColors.primary}
          />
        }
      >
        <View className="mx-4">
          {/* Header */}
          <View className="flex-row items-center justify-between">
            <Pressable onPress={() => {}}>
              <Text className="text-xl font-bold text-brandBlack-500">
                Palenque
                <Text className="text-primary-500">Mart</Text>
              </Text>
            </Pressable>

            <Pressable
              onPress={home.handleOpenOrders}
              accessibilityRole="button"
              accessibilityLabel={`Manage orders, ${home.orderCount} orders`}
              className="relative items-center justify-center w-10 h-10"
              hitSlop={10}
            >
              <Ionicons
                name="cube-outline"
                size={26}
                color={themeColors.text}
              />
              <VendorOrderBadge count={home.orderCount} />
            </Pressable>
          </View>

          {home.loading ? (
            <HomeLoadingSkeleton />
          ) : (
            <>
              {/* Welcome Card */}
              <View className="flex-row items-center justify-between px-4 py-4 mt-6 bg-white border rounded-lg border-white-600">
                <View className="flex-1 pr-4">
                  <Text className="text-xl font-semibold text-brandBlack-500">
                    Welcome Back, {home.firstName}!
                  </Text>
                  <Text className="font-sans mt-1 text-base text-white-700">
                    Here&apos;s what&apos;s happening in your store today
                  </Text>
                </View>

                <View className="items-center justify-center w-12 h-12 rounded-full bg-primary-50">
                  <Ionicons
                    name="storefront-outline"
                    size={22}
                    color={themeColors.primary}
                  />
                </View>
              </View>

              {/* Active Orders */}
              <View className="mt-6">
                <Text className="text-xl font-semibold text-brandBlack-500">
                  Active Orders
                </Text>

                <View className="items-center justify-center h-[104px] px-4 mt-3 bg-white border rounded-lg border-white-600">
                  <Text className="font-sans text-base text-center text-white-700">
                    No current active orders.
                  </Text>
                </View>
              </View>

              {/* Sales Activity */}
              <View className="mt-6">
                <Text className="text-xl font-semibold text-brandBlack-500">
                  Sales Activity
                </Text>

                <Pressable
                  onPress={home.handleSelectSalesPeriod}
                  className="flex-row items-center justify-between px-4 py-4 mt-3 bg-white border rounded-lg border-white-600"
                >
                  <View className="flex-row items-center gap-3">
                    <Ionicons
                      name="calendar-outline"
                      size={22}
                      color={themeColors.text}
                    />
                    <Text className="font-sans text-lg text-brandBlack-500">
                      {home.selectedPeriod}
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-down"
                    size={22}
                    color={themeColors.text}
                  />
                </Pressable>

                <View className="px-4 py-4 mt-3 bg-white border rounded-lg border-white-600">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-sans text-lg text-brandBlack-500">
                      Total Sales
                    </Text>
                    <Text className="font-sans text-lg text-primary-500">
                      P 0.00
                    </Text>
                  </View>

                  <View className="flex-row justify-around mt-7">
                    <View className="items-center">
                      <Text className="text-xl font-semibold text-brandBlack-500">
                        0
                      </Text>
                      <Text className="font-sans mt-1 text-base text-white-700">
                        Total Orders
                      </Text>
                    </View>

                    <View className="items-center">
                      <Text className="text-xl font-semibold text-brandBlack-500">
                        0
                      </Text>
                      <Text className="font-sans mt-1 text-base text-white-700">
                        Products Sold
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default HomeScreen;
