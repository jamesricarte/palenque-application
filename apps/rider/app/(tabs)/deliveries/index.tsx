import {
  FilterPanelList,
  FilterStrip,
  FilterTransition,
} from "@palenque/native-ui";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { themeColors } from "@palenque/design-tokens";

import DeliveryActionModal from "@/src/features/deliveries/components/DeliveryActionModal";
import DeliveryListPlaceholder from "@/src/features/deliveries/components/DeliveryListPlaceholder";
import DeliveryListSkeleton from "@/src/features/deliveries/components/DeliveryListSkeleton";
import DeliveryCard from "@/src/features/deliveries/components/DeliveryCard";
import useDeliveries from "@/src/features/deliveries/useDeliveries";

const DeliveriesScreen = () => {
  const deliveries = useDeliveries();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <View className="px-4 pt-3 pb-5 bg-white border-b border-white-600">
        <Text className="text-xl font-bold text-brandBlack-500">
          Deliveries
        </Text>
      </View>
      <View className="px-4 py-4 bg-white border-b border-white-600">
        <FilterStrip
          items={deliveries.deliveryFilters}
          selected={deliveries.selectedFilter}
          getKey={(filter) => filter}
          renderItem={(filter) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{
                selected: deliveries.selectedFilter === filter,
              }}
              onPress={() => deliveries.selectFilter(filter)}
              className={
                deliveries.selectedFilter === filter
                  ? "rounded-lg border border-primary-500 bg-primary-500 px-4 py-2"
                  : "rounded-lg border border-white-600 bg-white px-4 py-2"
              }
            >
              <Text
                className={
                  deliveries.selectedFilter === filter
                    ? "font-sans text-[13px] text-white"
                    : "font-sans text-[13px] text-brandBlack-500"
                }
              >
                {filter}
              </Text>
            </Pressable>
          )}
        />
      </View>
      <FilterTransition
        key={deliveries.filterScope}
        selectedIndex={deliveries.deliveryFilters.indexOf(
          deliveries.selectedFilter,
        )}
        selectedKey={deliveries.selectedFilter}
        filterKeys={deliveries.deliveryFilters}
        onSelectFilter={deliveries.selectFilter}
        preview={
          <View className="px-4 py-4">
            <DeliveryListSkeleton />
          </View>
        }
      >
        <FilterPanelList
          data={deliveries.visibleDeliveries}
          keyExtractor={(delivery) => delivery.id}
          renderItem={({ item: delivery }) => (
            <DeliveryCard
              delivery={delivery}
              onPress={() => deliveries.handleOpenDelivery(delivery.id)}
              onAction={(action) => deliveries.handleAction(delivery, action)}
              processing={deliveries.processingId === delivery.id}
            />
          )}
          refreshControl={
            <RefreshControl refreshing={false} onRefresh={deliveries.refresh} />
          }
          contentContainerClassName="px-4 py-4"
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View className="h-4" />}
          onEndReached={
            deliveries.paginationError ? undefined : deliveries.loadMore
          }
          onEndReachedThreshold={0.35}
          ListHeaderComponent={
            deliveries.error && !deliveries.paginationError ? (
              <View className="mb-4 gap-2">
                <Text accessibilityRole="alert" className="font-sans text-danger">
                  {deliveries.error}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={deliveries.refresh}
                >
                  <Text className="font-medium text-primary-500">Try again</Text>
                </Pressable>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            deliveries.loading ? (
              <DeliveryListSkeleton />
            ) : deliveries.loaded ? (
              <DeliveryListPlaceholder filter={deliveries.selectedFilter} />
            ) : undefined
          }
          ListFooterComponent={
            deliveries.loadingMore ? (
              <ActivityIndicator className="py-4" color={themeColors.primary} />
            ) : deliveries.hasMore ? (
              <Pressable
                accessibilityRole="button"
                disabled={deliveries.updating}
                onPress={deliveries.loadMore}
                className="items-center gap-2 p-4"
              >
                {deliveries.paginationError ? (
                  <Text
                    accessibilityRole="alert"
                    className="font-sans text-danger"
                  >
                    {deliveries.error}
                  </Text>
                ) : null}
                <Text className="font-medium text-primary-500">
                  {deliveries.paginationError
                    ? "Try again"
                    : "Load more deliveries"}
                </Text>
              </Pressable>
            ) : undefined
          }
        />
      </FilterTransition>

      {/* Modals */}
      <DeliveryActionModal actions={deliveries.actions} />
    </SafeAreaView>
  );
};

export default DeliveriesScreen;
