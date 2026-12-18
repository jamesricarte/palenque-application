import { Clock3, MapPin, PackageCheck } from "lucide-react-native";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import useDeliveries from "@/src/features/deliveries/useDeliveries";
import { themeColors } from "@palenque/design-tokens";

const DeliveriesScreen = () => {
  const deliveries = useDeliveries();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 pb-8"
      >
        <View className="pb-5 pt-6">
          <Text className="text-2xl font-bold text-brandBlack-500">
            Deliveries
          </Text>
          <Text className="mt-1 font-sans text-sm text-white-700">
            Keep track of your trips today.
          </Text>
        </View>

        <View className="mb-5 flex-row gap-2 rounded-xl bg-white p-1">
          {deliveries.deliveryFilters.map((filter) => (
            <Pressable
              key={filter}
              onPress={() => deliveries.handleSelectFilter(filter)}
              accessibilityRole="button"
              accessibilityState={{
                selected: deliveries.selectedFilter === filter,
              }}
              className={`flex-1 items-center rounded-lg py-2.5 ${deliveries.selectedFilter === filter ? "bg-primary-500" : "bg-white"}`}
            >
              <Text
                className={`text-xs font-semibold ${deliveries.selectedFilter === filter ? "text-white" : "text-white-700"}`}
              >
                {filter}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="gap-3">
          {deliveries.visibleDeliveries.map((delivery) => (
            <View
              key={delivery.id}
              className="rounded-xl border border-white-600 bg-white p-4"
            >
              <View className="mb-4 flex-row items-center justify-between">
                <View>
                  <Text className="font-sans text-xs text-white-700">
                    ORDER #{delivery.id}
                  </Text>
                  <Text className="mt-1 text-sm font-semibold text-brandBlack-500">
                    {delivery.merchant}
                  </Text>
                </View>
                <View
                  className={`rounded-full px-2.5 py-1 ${delivery.active ? "bg-primary-50" : "bg-secondary-50"}`}
                >
                  <Text
                    className={`text-[10px] font-semibold ${delivery.active ? "text-primary-600" : "text-secondary-600"}`}
                  >
                    {delivery.status.toUpperCase()}
                  </Text>
                </View>
              </View>

              <View className="gap-3 rounded-lg bg-surface p-3">
                <View className="flex-row items-start gap-2.5">
                  <PackageCheck size={16} color={themeColors.secondary} />
                  <View className="flex-1">
                    <Text className="font-sans text-[10px] text-white-700">
                      PICKUP
                    </Text>
                    <Text className="mt-0.5 text-xs font-medium text-brandBlack-500">
                      {delivery.pickup}
                    </Text>
                  </View>
                </View>
                <View className="flex-row items-start gap-2.5">
                  <MapPin size={16} color={themeColors.primary} />
                  <View className="flex-1">
                    <Text className="font-sans text-[10px] text-white-700">
                      DROPOFF
                    </Text>
                    <Text className="mt-0.5 text-xs font-medium text-brandBlack-500">
                      {delivery.dropoff}
                    </Text>
                  </View>
                </View>
              </View>

              <View className="mt-3 flex-row items-center justify-between border-t border-white-600 pt-3">
                <View className="flex-row items-center gap-1.5">
                  <Clock3 size={14} color={themeColors.muted} />
                  <Text className="font-sans text-xs text-white-700">
                    {delivery.time}
                  </Text>
                </View>
                <Text className="text-sm font-semibold text-primary-500">
                  {delivery.amount}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default DeliveriesScreen;
