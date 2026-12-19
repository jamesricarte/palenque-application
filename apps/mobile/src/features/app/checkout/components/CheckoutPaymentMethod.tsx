import { CircleCheck } from "lucide-react-native";
import { Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";

export const CheckoutPaymentMethod = ({ isDelivery }: { isDelivery: boolean }) => (
  <View className="gap-3">
    <Text className="text-[18px] font-semibold text-ink">Payment Method</Text>
    <View className="flex-row items-center gap-3 rounded-lg border border-border bg-white p-4">
      <Text accessibilityElementsHidden importantForAccessibility="no" className="text-lg">💵</Text>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="text-base font-medium text-ink">
          {isDelivery ? "Cash on Delivery" : "Cash on Pickup"}
        </Text>
        <Text className="font-sans text-sm leading-6 text-muted">
          {isDelivery
            ? "Pay the rider when your order arrives."
            : "Pay directly to the vendor when collecting."}
        </Text>
      </View>
      <CircleCheck size={20} color={themeColors.primary} />
    </View>
  </View>
);
