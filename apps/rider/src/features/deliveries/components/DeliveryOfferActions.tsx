import { Pressable, Text, View } from "react-native";

import { deliveryActionCopy } from "@/src/features/deliveries/deliveryActionCopy";

export default function DeliveryOfferActions({
  onAction,
  processing,
}: {
  onAction: (action: "accept" | "decline") => void;
  processing: boolean;
}) {
  return (
    <View className="flex-row gap-3">
      <Pressable
        accessibilityRole="button"
        disabled={processing}
        onPress={(event) => {
          event.stopPropagation();
          onAction("decline");
        }}
        className="flex-1 items-center rounded-lg border border-white-600 bg-white py-3"
      >
        <Text className="font-medium text-brandBlack-500">Decline</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        disabled={processing}
        onPress={(event) => {
          event.stopPropagation();
          onAction("accept");
        }}
        className="flex-1 items-center rounded-lg bg-primary-500 py-3"
      >
        <Text className="font-semibold text-white">
          {deliveryActionCopy.accept.button}
        </Text>
      </Pressable>
    </View>
  );
}
