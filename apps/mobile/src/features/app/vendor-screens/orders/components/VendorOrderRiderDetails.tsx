import { Image, Text, View } from "react-native";
import { getInitials } from "@palenque/shared-utils";

import type { VendorOrderCard } from "@/src/features/app/vendor-screens/orders/useVendorOrders";
import { formatVendorOrderTime } from "@/src/features/app/vendor-screens/orders/useVendorOrders";

export default function VendorOrderRiderDetails({ delivery }: {
  delivery: NonNullable<VendorOrderCard["delivery"]>;
}) {
  if (!delivery.rider_id) return null;

  const rider = delivery.rider;
  const firstName = rider?.first_name?.trim() ?? "";
  const lastName = rider?.last_name?.trim() ?? "";
  const name = [firstName, lastName].filter(Boolean).join(" ");
  const initials = name ? getInitials(firstName, lastName) : "R";
  const riderInfo = [
    ["Mobile number", rider?.phone],
    ["Vehicle", rider?.vehicle],
    ["Plate number", rider?.plate_number],
    ["Service area", rider?.service_area],
  ];
  const timeline = [
    ["Accepted", delivery.accepted_at],
    ["Picked up", delivery.picked_up_at],
    ["Delivered", delivery.delivered_at],
  ];

  return (
    <View className="gap-3 rounded-lg border border-white-600 bg-white p-4">
      <Text className="text-xl font-semibold text-brandBlack-500">Delivery rider</Text>
      <View className="flex-row items-center gap-3">
        {rider?.profileImageUrl ? (
          <Image source={{ uri: rider.profileImageUrl }} className="h-12 w-12 rounded-full bg-surface" />
        ) : (
          <View className="h-12 w-12 items-center justify-center rounded-full bg-primary-50">
            <Text className="text-base font-semibold text-primary-500">{initials}</Text>
          </View>
        )}
        <Text className="flex-1 text-base font-medium text-brandBlack-500">{name || "Assigned rider"}</Text>
      </View>
      {riderInfo.map(([label, value]) => value ? (
        <DetailRow key={label} label={label ?? ""} value={value} />
      ) : null)}
      {timeline.some(([, timestamp]) => timestamp) && (
        <View className="gap-2 border-t border-white-600 pt-3">
          <Text className="text-base font-semibold text-brandBlack-500">Delivery timeline</Text>
          {timeline.map(([label, timestamp]) => timestamp ? (
            <DetailRow key={label} label={label ?? ""} value={formatVendorOrderTime(timestamp)} />
          ) : null)}
        </View>
      )}
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-3">
      <Text className="font-sans text-sm text-white-700">{label}</Text>
      <Text className="flex-1 text-right font-sans text-sm text-brandBlack-500">{value}</Text>
    </View>
  );
}
