import { Bike, PackageCheck, Truck } from "lucide-react-native";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themeColors } from "@palenque/design-tokens";
import useDashboard from "@/src/features/dashboard/useDashboard";
import DeliveryActionModal from "@/src/features/deliveries/components/DeliveryActionModal";
import DeliveryCard from "@/src/features/deliveries/components/DeliveryCard";

const DashboardScreen = () => {
  const dashboard = useDashboard();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={dashboard.refresh} />
        }
        contentContainerClassName="gap-4 px-4 pb-8 pt-3"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-500">
            <Bike size={23} color={themeColors.white} />
          </View>
          <View>
            <Text className="text-lg font-bold text-brandBlack-500">
              Palenque Rider
            </Text>
            <Text className="font-sans text-xs text-white-700">
              {dashboard.rider.firstName}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-3 rounded-lg border border-white-600 bg-white p-4">
          <View
            className={dashboard.isOnline ? "h-3 w-3 rounded-full bg-secondary-500" : "h-3 w-3 rounded-full bg-white-700"}
          />
          <Text className="flex-1 text-base font-medium text-brandBlack-500">
            {dashboard.isOnline ? "You're online" : "You're offline"}
          </Text>
        </View>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-brandBlack-500">
            Delivery requests
          </Text>
          {dashboard.loading && <ActivityIndicator />}
          {dashboard.error ? (
            <Text className="font-sans text-danger">{dashboard.error}</Text>
          ) : null}
          {dashboard.offers.length === 0 ? (
            <View className="rounded-lg border border-white-600 bg-white p-4">
              <Text className="font-sans text-sm text-white-700">
                No new delivery requests.
              </Text>
            </View>
          ) : (
            dashboard.offers.map((delivery) => (
              <DeliveryCard
                key={delivery.id}
                delivery={delivery}
                onPress={() => dashboard.handleOpenDelivery(delivery.id)}
                onAction={(action) => dashboard.handleAction(delivery, action)}
                processing={dashboard.processingId === delivery.id}
              />
            ))
          )}
        </View>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-brandBlack-500">
            Today's deliveries
          </Text>
          <View className="flex-row gap-3">
            <View className="flex-1 gap-2 rounded-lg border border-white-600 bg-white p-4">
              <PackageCheck size={22} color={themeColors.secondary} />
              <Text className="text-xl font-bold text-brandBlack-500">
                {dashboard.deliveredToday}
              </Text>
              <Text className="font-sans text-sm text-white-700">
                Delivered
              </Text>
            </View>
            <View className="flex-1 gap-2 rounded-lg border border-white-600 bg-white p-4">
              <Truck size={22} color={themeColors.primary} />
              <Text className="text-xl font-bold text-brandBlack-500">
                {dashboard.activeCount}
              </Text>
              <Text className="font-sans text-sm text-white-700">Active</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Modals */}
      <DeliveryActionModal actions={dashboard.actions} />
    </SafeAreaView>
  );
};

export default DashboardScreen;
