import { Clock3, WalletCards } from "lucide-react-native";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import useEarnings from "@/src/features/earnings/useEarnings";
import { themeColors } from "@palenque/design-tokens";

const EarningsScreen = () => {
  const earnings = useEarnings();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 pb-8"
      >
        <View className="pb-5 pt-6">
          <Text className="text-2xl font-bold text-brandBlack-500">
            Earnings
          </Text>
          <Text className="mt-1 font-sans text-sm text-white-700">
            Your delivery earnings for today.
          </Text>
        </View>

        <View className="rounded-xl border border-white-600 bg-white p-5">
          <View className="flex-row items-center justify-between">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-50">
              <WalletCards size={21} color={themeColors.primary} />
            </View>
            <View className="flex-row items-center gap-1 rounded-full bg-secondary-50 px-2.5 py-1">
              <Clock3 size={13} color={themeColors.secondary} />
              <Text className="text-[10px] font-semibold text-secondary-600">
                TODAY
              </Text>
            </View>
          </View>
          <Text className="mt-5 font-sans text-xs text-white-700">
            TOTAL EARNED
          </Text>
          <Text className="mt-1 text-3xl font-bold text-brandBlack-500">
            {earnings.total}
          </Text>
          <Text className="mt-1 font-sans text-xs text-white-700">
            From {earnings.deliveries} completed deliveries
          </Text>
        </View>

        <View className="mt-4 flex-row gap-3">
          <View className="flex-1 rounded-xl border border-white-600 bg-white p-4">
            <Text className="font-sans text-xs text-white-700">
              Delivery pay
            </Text>
            <Text className="mt-2 text-base font-semibold text-brandBlack-500">
              {earnings.basePay}
            </Text>
          </View>
          <View className="flex-1 rounded-xl border border-white-600 bg-white p-4">
            <Text className="font-sans text-xs text-white-700">Tips</Text>
            <Text className="mt-2 text-base font-semibold text-brandBlack-500">
              {earnings.tips}
            </Text>
          </View>
        </View>

        <View className="mb-3 mt-7 flex-row items-center justify-between">
          <Text className="text-base font-semibold text-brandBlack-500">
            Recent deliveries
          </Text>
          <Text className="font-sans text-xs text-white-700">Today</Text>
        </View>

        <View className="rounded-xl border border-white-600 bg-white">
          {earnings.deliveryEarnings.map((delivery, index) => (
            <View
              key={delivery.id}
              className={`flex-row items-center gap-3 p-4 ${index > 0 ? "border-t border-white-600" : ""}`}
            >
              <View className="h-10 w-10 items-center justify-center rounded-full bg-secondary-50">
                <Clock3 size={18} color={themeColors.secondary} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-medium text-brandBlack-500">
                  {delivery.destination}
                </Text>
                <Text className="mt-0.5 font-sans text-xs text-white-700">
                  Order #{delivery.id} · {delivery.time}
                </Text>
              </View>
              <Text className="text-sm font-semibold text-brandBlack-500">
                {delivery.amount}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default EarningsScreen;
