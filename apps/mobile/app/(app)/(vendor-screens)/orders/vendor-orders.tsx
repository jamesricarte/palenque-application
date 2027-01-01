import {
  FilterPanelList,
  FilterStrip,
  FilterTransition,
} from "@palenque/native-ui";
import VendorOrderConfirmationModal from "@/src/features/app/vendor-screens/orders/components/VendorOrderConfirmationModal";
import { ArrowLeft, ClipboardList } from "lucide-react-native";
import { themeColors } from "@/src/constants/theme";
import React from "react";
import VendorOrderCard from "@/src/features/app/vendor-screens/orders/components/VendorOrderCard";
import {
  ActivityIndicator,
  View,
  Text,
  Pressable,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useVendorOrders } from "@/src/features/app/vendor-screens/orders/useVendorOrders";
import VendorOrdersLoadingSkeleton from "@/src/features/app/vendor-screens/orders/components/VendorOrdersLoadingSkeleton";
import {
  withVendorAccess,
  type VendorAccessScreenProps,
} from "@/src/features/app/vendor-tabs/components/withVendorAccess";

const emptyStateCopy = {
  All: ["No orders yet", "Orders from customers will appear here."],
  New: [
    "No new orders",
    "Orders waiting for your confirmation will appear here.",
  ],
  Confirmed: [
    "No confirmed orders",
    "Accepted orders will appear here until you start preparing them.",
  ],
  Preparing: [
    "No orders being prepared",
    "Orders you are preparing will appear here.",
  ],
  Ready: [
    "No orders ready yet",
    "Orders ready for pickup or delivery will appear here.",
  ],
  "Picked up": [
    "No orders in transit",
    "Orders collected by a rider will appear here.",
  ],
  Completed: [
    "No completed orders yet",
    "Orders will appear here after pickup or delivery is complete.",
  ],
  Cancelled: ["No cancelled orders", "Cancelled orders will appear here."],
} as const;

const VendorOrdersScreen = ({ accessLoading }: VendorAccessScreenProps) => {
  const orderList = useVendorOrders(undefined, accessLoading);
  const [emptyTitle, emptyDescription] = emptyStateCopy[orderList.activeTab];

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />

      {/* Header */}
      <View className="flex-row items-center px-4 pt-2 pb-5 border-b border-white-600 bg-white">
        <Pressable className="mr-3" hitSlop={10} onPress={orderList.handleBack}>
          <ArrowLeft size={24} color={themeColors.text} />
        </Pressable>

        <Text className="text-xl font-bold text-brandBlack-500">
          Manage Orders
        </Text>
      </View>

      {/* Tabs */}
      <View className="px-4 py-4 border-b border-white-600 bg-white">
        <FilterStrip
          items={orderList.orderTabs}
          selected={orderList.activeTab}
          getKey={(tab) => tab}
          renderItem={(tab) => {
            const isActive = orderList.activeTab === tab;

            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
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
          }}
        />
      </View>

      <FilterTransition
        key={orderList.filterScope}
        selectedIndex={orderList.orderTabs.indexOf(orderList.activeTab)}
        selectedKey={orderList.activeTab}
        filterKeys={orderList.orderTabs}
        onSelectFilter={orderList.setActiveTab}
        preview={
          <View className="px-4 pt-4">
            <VendorOrdersLoadingSkeleton />
          </View>
        }
      >
        <FilterPanelList
          data={orderList.orders}
          keyExtractor={(order) => order.id}
          alwaysBounceVertical
          className="flex-1"
          contentContainerClassName="grow gap-4 px-4 pt-4 pb-10"
          onEndReached={
            orderList.moreError ? undefined : orderList.handleLoadMore
          }
          onEndReachedThreshold={0.5}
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
          ListHeaderComponent={
            orderList.loadError && !orderList.moreError ? (
              <Text
                accessibilityRole="alert"
                className="font-sans text-sm text-danger"
              >
                Couldn’t load your store’s orders. Pull down to try again.
              </Text>
            ) : undefined
          }
          ListEmptyComponent={
            orderList.loading ? (
              <VendorOrdersLoadingSkeleton />
            ) : orderList.listLoaded ? (
              <View className="items-center justify-center px-4 py-16">
                <View className="h-20 w-20 items-center justify-center rounded-full bg-primary-50">
                  <ClipboardList size={34} color={themeColors.primary} />
                </View>
                <Text className="mt-5 text-center text-xl font-semibold text-brandBlack-500">
                  {emptyTitle}
                </Text>
                <Text className="mt-3 text-center font-sans text-base leading-6 text-white-700">
                  {emptyDescription}
                </Text>
              </View>
            ) : undefined
          }
          ListFooterComponent={
            orderList.loadingMore ? (
              <ActivityIndicator color={themeColors.primary} />
            ) : orderList.moreError ? (
              <Pressable
                onPress={orderList.handleLoadMore}
                className="items-center py-3"
              >
                <Text className="font-medium text-primary-500">
                  Retry loading more orders
                </Text>
              </Pressable>
            ) : undefined
          }
          renderItem={({ item: order }) => (
            <VendorOrderCard
              order={order}
              orderList={orderList}
              onPress={() => orderList.handleOpenOrder(order.id)}
            />
          )}
        />
      </FilterTransition>

      {/* Modals */}
      {orderList.confirmation && (
        <VendorOrderConfirmationModal
          action={orderList.confirmation.action}
          alreadyPaid={orderList.confirmation.alreadyPaid}
          busy={orderList.processingOrderId !== null}
          error={orderList.actionError}
          animationType="none"
          onClose={orderList.closeConfirmation}
          onConfirm={orderList.confirmOrderAction}
        />
      )}
    </SafeAreaView>
  );
};

export default withVendorAccess(VendorOrdersScreen);
