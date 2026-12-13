import { themeColors } from "@/src/constants/theme";
import React from "react";
import {
  View,
  Text,
  Pressable,
  Image,
  RefreshControl,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useOrders } from "@/src/features/app/consumer-tabs/orders/useOrders";
import CashIcon from "@/src/assets/cashIcon.png";
import OrdersLoadingSkeleton from "@/src/features/app/consumer-tabs/orders/components/OrdersLoadingSkeleton";

const statusLabelMap = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
} as const;

const statusClassNameMap = {
  pending: "bg-secondary-500",
  confirmed: "bg-secondary-500",
  preparing: "bg-secondary-500",
  ready: "bg-secondary-500",
  completed: "bg-brandBlack-400",
  cancelled: "bg-red-500",
} as const;

const emptyStateCopyMap = {
  All: {
    title: "No market orders yet",
    description:
      "Fresh finds from your favorite wet market vendors will appear here once you place an order.",
  },
  Pending: {
    title: "No pending orders right now",
    description:
      "You have no market orders waiting to be confirmed or prepared at the moment.",
  },
  Preparing: {
    title: "No orders being prepared",
    description:
      "Your fresh picks are not being packed just yet. Check again after your next order is confirmed.",
  },
  Ready: {
    title: "No orders ready yet",
    description: "Orders ready for pickup or delivery will appear here.",
  },
  Completed: {
    title: "No completed orders yet",
    description:
      "Orders will appear here after they have been picked up or delivered.",
  },
  Cancelled: {
    title: "No cancelled orders",
    description:
      "Good news, you do not have any cancelled wet market orders for this filter.",
  },
} as const;

const VendorOrdersScreen = () => {
  const orderList = useOrders();
  const emptyStateCopy =
    emptyStateCopyMap[orderList.activeTab as keyof typeof emptyStateCopyMap];

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <StatusBar style="dark" />

      {/* Header */}
      <View className="flex-row items-center px-4 pt-2 pb-5 border-b border-white-600 bg-white">
        <Text className="text-xl font-bold text-brandBlack-500">My Orders</Text>
      </View>

      {/* Tabs */}
      <View className="px-4 py-4 border-b border-white-600 bg-white">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            {orderList.orderTabs.map((tab) => {
              const isActive = orderList.activeTab === tab;

              return (
                <Pressable
                  key={tab}
                  onPress={() => orderList.setActiveTab(tab)}
                  className={`px-4 py-2 rounded-lg border ${
                    isActive
                      ? "bg-primary-500 border-primary-500"
                      : "bg-white border-white-600"
                  }`}
                >
                  <Text
                    className={`font-sans text-[13px] ${
                      isActive ? "text-white" : "text-brandBlack-500"
                    }`}
                  >
                    {tab}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>

      <ScrollView
        alwaysBounceVertical
        className="flex-1"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 40,
        }}
        refreshControl={
          <RefreshControl
            colors={[themeColors.primary]}
            enabled={!orderList.loading}
            onRefresh={orderList.handleRefresh}
            refreshing={orderList.refreshing}
            tintColor={themeColors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {!orderList.loading && orderList.loadError ? (
          <Text
            accessibilityRole="alert"
            className="mb-4 font-sans text-sm text-danger"
          >
            Couldn’t load your orders. Pull down to try again.
          </Text>
        ) : null}

        {orderList.loading ? (
          <OrdersLoadingSkeleton />
        ) : orderList.orders.length === 0 && !orderList.loadError ? (
          <View className="items-center justify-center px-4 py-16">
            <View className="items-center justify-center w-20 h-20 rounded-full bg-primary-50">
              <Ionicons
                name="basket-outline"
                size={34}
                color={themeColors.primary}
              />
            </View>

            <Text className="mt-5 text-xl font-semibold text-center text-brandBlack-500">
              {emptyStateCopy.title}
            </Text>

            <Text className="font-sans mt-3 text-base leading-6 text-center text-white-700">
              {emptyStateCopy.description}
            </Text>
          </View>
        ) : (
          <View className="gap-4">
            {orderList.orders.map((order) => {
              const isExpanded = orderList.expandedOrderIds.includes(order.id);
              const firstVendorOrder = order.vendorOrders[0];
              const firstItem = firstVendorOrder?.items[0] ?? null;
              const hasMultipleItems =
                order.vendorOrders.reduce(
                  (sum, vendorOrder) => sum + vendorOrder.items.length,
                  0,
                ) > 1;

              return (
                <Pressable
                  key={order.id}
                  className="p-4 bg-white border rounded-lg border-white-600"
                  onPress={() => orderList.handleOrderCardPress(order.id)}
                >
                  {/* Top Row */}
                  <View className="flex-row items-start justify-between mb-2">
                    <View className="flex-1 pr-3">
                      <Text className="text-lg font-medium text-brandBlack-500">
                        Order #{order.orderNumber}
                      </Text>
                    </View>

                    <View
                      className={`px-4 py-1 rounded-full ${statusClassNameMap[order.status]}`}
                    >
                      <Text className="font-sans text-sm text-white">
                        {order.status === "ready" && order.fulfillment === "pickup"
                          ? "Ready for pickup"
                          : statusLabelMap[order.status]}
                      </Text>
                    </View>
                  </View>

                  {/* Products */}
                  <View className="gap-3 mb-4">
                    {isExpanded ? (
                      order.vendorOrders.map((vendorOrder) => (
                        <View key={vendorOrder.id} className="gap-3">
                          <View className="flex-row items-center gap-2">
                            {vendorOrder.vendorImage ? (
                              <Image
                                source={{ uri: vendorOrder.vendorImage }}
                                className="w-8 h-8 rounded-full"
                                resizeMode="cover"
                              />
                            ) : (
                              <View className="items-center justify-center w-8 h-8 rounded-full bg-surface">
                                <Text className="text-[12px] font-semibold text-brandBlack-500">
                                  {vendorOrder.vendorInitials}
                                </Text>
                              </View>
                            )}

                            <Text className="font-sans mt-1 text-white-700">
                              {vendorOrder.vendorName}
                            </Text>
                          </View>

                          {vendorOrder.items.map((item) => (
                            <View
                              key={item.id}
                              className="flex-row items-center"
                            >
                              {item.image ? (
                                <Image
                                  source={{ uri: item.image }}
                                  className="w-[52px] h-[52px] rounded-lg"
                                  resizeMode="cover"
                                />
                              ) : (
                                <View className="w-[52px] h-[52px] rounded-lg bg-surface" />
                              )}

                              <View className="flex-1 ml-3">
                                <Text className="text-base font-medium text-brandBlack-500">
                                  {item.name}
                                </Text>
                                <Text className="font-sans text-[13px] text-white-700">
                                  {item.unit}
                                </Text>
                                <Text className="font-sans text-base text-primary-500">
                                  {item.priceLabel}
                                </Text>
                              </View>

                              <Text className="font-sans text-base text-white-700">
                                Qty:{item.quantity}
                              </Text>
                            </View>
                          ))}
                        </View>
                      ))
                    ) : firstItem ? (
                      <View className="gap-3">
                        <View className="flex-row items-center gap-2">
                          {firstVendorOrder.vendorImage ? (
                            <Image
                              source={{ uri: firstVendorOrder.vendorImage }}
                              className="w-8 h-8 rounded-full"
                              resizeMode="cover"
                            />
                          ) : (
                            <View className="items-center justify-center w-8 h-8 rounded-full bg-surface">
                              <Text className="text-[12px] font-semibold text-brandBlack-500">
                                {firstVendorOrder?.vendorInitials ?? "V"}
                              </Text>
                            </View>
                          )}

                          <Text className="font-sans mt-1 text-white-700">
                            {firstVendorOrder?.vendorName ?? "Vendor Name"}
                          </Text>
                        </View>

                        <View className="flex-row items-center">
                          {firstItem.image ? (
                            <Image
                              source={{ uri: firstItem.image }}
                              className="w-[52px] h-[52px] rounded-lg"
                              resizeMode="cover"
                            />
                          ) : (
                            <View className="w-[52px] h-[52px] rounded-lg bg-surface" />
                          )}

                          <View className="flex-1 ml-3">
                            <Text className="text-base font-medium text-brandBlack-500">
                              {firstItem.name}
                            </Text>
                            <Text className="font-sans text-[13px] text-white-700">
                              {firstItem.unit}
                            </Text>
                            <Text className="font-sans text-base text-primary-500">
                              {firstItem.priceLabel}
                            </Text>
                          </View>

                          <Text className="font-sans text-base text-white-700">
                            Qty:{firstItem.quantity}
                          </Text>
                        </View>
                      </View>
                    ) : null}
                  </View>

                  {hasMultipleItems && (
                    <Pressable
                      onPress={() => orderList.toggleOrderExpansion(order.id)}
                      className="flex-row items-center justify-center gap-1 mb-4"
                    >
                      <Text className="text-sm font-medium text-primary-500">
                        {isExpanded ? "View Less" : "View More"}
                      </Text>
                      <Ionicons
                        name={isExpanded ? "chevron-up" : "chevron-down"}
                        size={16}
                        color={themeColors.secondary}
                      />
                    </Pressable>
                  )}

                  {/* Total */}
                  <View className="flex-row items-center justify-between mb-4">
                    <Text className="font-medium text-brandBlack-500">
                      Total ({order.totalItems} items):
                    </Text>
                    <Text className="font-medium text-primary-500">
                      {order.totalAmount}
                    </Text>
                  </View>

                  {/* Date and Payment */}
                  <View className="flex-row items-start justify-between">
                    <Text className="flex-1 pr-3 text-sm font-medium text-white-700">
                      {order.createdAt}
                    </Text>

                    <View className="flex-row items-center gap-1">
                      <Image
                        className="w-6 h-6 rounded-lg opacity-75"
                        resizeMode="cover"
                        source={CashIcon}
                      />
                      <Text className="text-sm font-medium text-white-700">
                        {order.paymentMethod}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default VendorOrdersScreen;
