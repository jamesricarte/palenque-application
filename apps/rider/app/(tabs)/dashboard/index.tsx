import {
  ArrowUpRight,
  Bike,
  ChevronRight,
  MapPin,
  PackageCheck,
  Star,
} from "lucide-react-native";
import { ScrollView, Switch, Text, View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import useDashboard from "@/src/features/dashboard/useDashboard";
import { themeColors } from "@palenque/design-tokens";

const DashboardScreen = () => {
  const dashboard = useDashboard();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 pb-8"
      >
        <View className="flex-row items-center justify-between pb-6 pt-3">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-500">
              <Bike size={23} color={themeColors.white} strokeWidth={1.8} />
            </View>
            <View>
              <Text className="text-base font-bold leading-5 text-brandBlack-500">
                palenque
              </Text>
              <Text className="text-[10px] font-semibold tracking-[1.3px] text-white-700">
                RIDER
              </Text>
            </View>
          </View>
          <View className="h-11 w-11 items-center justify-center rounded-full border border-white-600 bg-white">
            <Text className="text-sm font-semibold text-primary-500">
              {dashboard.rider.initials}
            </Text>
          </View>
        </View>

        <View className="mb-5">
          <Text className="text-2xl font-bold leading-8 text-brandBlack-500">
            {dashboard.greeting}, {dashboard.rider.firstName}
          </Text>
          <Text className="mt-1 font-sans text-sm text-white-700">
            Your day, at a glance.
          </Text>
        </View>

        <View className="mb-5 flex-row items-center justify-between rounded-xl border border-white-600 bg-white p-4">
          <View className="flex-1 flex-row items-center gap-3">
            <View
              className={`h-11 w-11 items-center justify-center rounded-full ${dashboard.isOnline ? "bg-secondary-50" : "bg-surface"}`}
            >
              <Bike
                size={21}
                color={
                  dashboard.isOnline ? themeColors.secondary : themeColors.muted
                }
              />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-semibold text-brandBlack-500">
                {dashboard.isOnline ? "You're online" : "You're offline"}
              </Text>
              <Text className="mt-0.5 font-sans text-xs text-white-700">
                {dashboard.isOnline
                  ? "Ready for your next delivery"
                  : "Turn on availability to get orders"}
              </Text>
            </View>
          </View>
          <Switch
            value={dashboard.isOnline}
            onValueChange={dashboard.handleToggleAvailability}
            trackColor={{
              false: themeColors.border,
              true: themeColors.secondary,
            }}
            thumbColor={themeColors.white}
            accessibilityLabel="Toggle rider availability"
          />
        </View>

        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-base font-semibold text-brandBlack-500">
            Today's progress
          </Text>
          <Text className="font-sans text-xs text-white-700">
            Updated just now
          </Text>
        </View>

        <View className="mb-6 flex-row gap-2.5">
          {dashboard.stats.map((stat) => (
            <View
              key={stat.id}
              className="flex-1 rounded-xl border border-white-600 bg-white p-3.5"
            >
              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-xs text-white-700">
                  {stat.label}
                </Text>
                {stat.id === "earned" ? (
                  <ArrowUpRight size={16} color={themeColors.secondary} />
                ) : stat.id === "trips" ? (
                  <PackageCheck size={16} color={themeColors.primary} />
                ) : (
                  <Star
                    size={16}
                    color={themeColors.primary}
                    fill={themeColors.primary}
                  />
                )}
              </View>
              <Text className="mt-2 text-lg font-bold text-brandBlack-500">
                {stat.id === "rating" ? dashboard.rider.rating : stat.value}
              </Text>
            </View>
          ))}
        </View>

        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-base font-semibold text-brandBlack-500">
            Active delivery
          </Text>
          <View className="rounded-full bg-primary-50 px-2.5 py-1">
            <Text className="text-[10px] font-semibold text-primary-600">
              IN PROGRESS
            </Text>
          </View>
        </View>

        <View className="rounded-xl border border-white-600 bg-white p-4">
          <View className="flex-row items-center justify-between border-b border-white-600 pb-3">
            <View>
              <Text className="font-sans text-xs text-white-700">ORDER</Text>
              <Text className="mt-0.5 text-sm font-semibold text-brandBlack-500">
                #{dashboard.activeDelivery.id}
              </Text>
            </View>
            <Text className="text-sm font-semibold text-primary-500">
              {dashboard.activeDelivery.amount}
            </Text>
          </View>

          <View className="flex-row gap-3 py-4">
            <View className="w-4 items-center">
              <View className="h-2.5 w-2.5 rounded-full bg-secondary-500" />
              <View className="my-1 flex-1 border-l border-dashed border-white-600" />
              <View className="h-2.5 w-2.5 rounded-full border-2 border-primary-500 bg-white" />
            </View>
            <View className="flex-1 gap-4">
              <View>
                <Text className="font-sans text-xs text-white-700">
                  PICK UP FROM
                </Text>
                <Text className="mt-0.5 text-sm font-medium text-brandBlack-500">
                  {dashboard.activeDelivery.merchant}
                </Text>
                <Text className="mt-0.5 font-sans text-xs text-white-700">
                  {dashboard.activeDelivery.pickup}
                </Text>
              </View>
              <View>
                <Text className="font-sans text-xs text-white-700">
                  DELIVER TO
                </Text>
                <Text className="mt-0.5 text-sm font-medium text-brandBlack-500">
                  {dashboard.activeDelivery.dropoff}
                </Text>
                <View className="mt-0.5 flex-row items-center gap-1">
                  <MapPin size={13} color={themeColors.muted} />
                  <Text className="font-sans text-xs text-white-700">
                    {dashboard.activeDelivery.dropoffLocation}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <Pressable
            onPress={dashboard.handleOpenDeliveries}
            accessibilityRole="button"
            className="flex-row items-center justify-between rounded-lg bg-primary-500 px-4 py-3"
          >
            <Text className="text-sm font-semibold text-white">
              Open delivery
            </Text>
            <ChevronRight size={19} color={themeColors.white} />
          </Pressable>
        </View>

        <Pressable
          onPress={dashboard.handleOpenDeliveries}
          accessibilityRole="button"
          className="mt-4 flex-row items-center gap-3 rounded-xl border border-secondary-100 bg-secondary-50 p-4"
        >
          <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
            <PackageCheck size={21} color={themeColors.secondary} />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-semibold text-brandBlack-500">
              More trips are waiting
            </Text>
            <Text className="mt-0.5 font-sans text-xs text-white-700">
              Check your delivery list for today's assignments.
            </Text>
          </View>
          <ChevronRight size={18} color={themeColors.secondary} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

export default DashboardScreen;
