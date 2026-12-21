import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            {deliveries.deliveryFilters.map((filter) => (
              <Pressable
                key={filter}
                accessibilityRole="button"
                accessibilityState={{
                  selected: deliveries.selectedFilter === filter,
                }}
                onPress={() => deliveries.setSelectedFilter(filter)}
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
            ))}
          </View>
        </ScrollView>
      </View>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={deliveries.refresh} />
        }
        contentContainerClassName="gap-4 px-4 py-4"
        showsVerticalScrollIndicator={false}
      >
        {deliveries.error ? (
          <Text accessibilityRole="alert" className="font-sans text-danger">
            {deliveries.error}
          </Text>
        ) : null}
        {deliveries.loading ? (
          <DeliveryListSkeleton />
        ) : deliveries.visibleDeliveries.length === 0 ? (
          deliveries.updating || deliveries.error ? null : (
            <DeliveryListPlaceholder filter={deliveries.selectedFilter} />
          )
        ) : (
          deliveries.visibleDeliveries.map((delivery) => (
            <DeliveryCard
              key={delivery.id}
              delivery={delivery}
              onPress={() => deliveries.handleOpenDelivery(delivery.id)}
              onAction={(action) => deliveries.handleAction(delivery, action)}
              processing={deliveries.processingId === delivery.id}
            />
          ))
        )}
        {deliveries.hasMore && (
          <Pressable
            disabled={deliveries.updating}
            onPress={deliveries.loadMore}
            className="items-center p-4"
          >
            <Text className="font-medium text-primary-500">
              Load more deliveries
            </Text>
          </Pressable>
        )}
      </ScrollView>

      {/* Modals */}
      <DeliveryActionModal actions={deliveries.actions} />
    </SafeAreaView>
  );
};

export default DeliveriesScreen;
