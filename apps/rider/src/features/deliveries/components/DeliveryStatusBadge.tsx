import { Text, View } from "react-native";

import {
  deliveryStatusLabels,
  type DeliveryStatus,
} from "@/src/features/deliveries/deliveryData";

const statusClasses: Record<DeliveryStatus, string> = {
  offered: "bg-secondary-500",
  assigned: "bg-secondary-500",
  picked_up: "bg-secondary-500",
  delivered: "bg-brandBlack-400",
  declined: "bg-red-500",
};

const DeliveryStatusBadge = ({ status }: { status: DeliveryStatus }) => (
  <View className={`rounded-full px-4 py-1 ${statusClasses[status]}`}>
    <Text className="font-sans text-sm text-white">
      {deliveryStatusLabels[status]}
    </Text>
  </View>
);

export default DeliveryStatusBadge;
