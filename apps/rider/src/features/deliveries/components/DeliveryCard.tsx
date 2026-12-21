import { ChevronDown, ChevronUp, MapPin } from "lucide-react-native";
import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

import { themeColors } from "@palenque/design-tokens";
import {
  formatDeliveryTime,
  nextDeliveryActions,
  type Delivery,
} from "@/src/features/deliveries/deliveryData";
import {
  deliveryActionCopy,
  type RiderAction,
} from "@/src/features/deliveries/deliveryActionCopy";
import DeliveryProductImage from "@/src/features/deliveries/components/DeliveryProductImage";
import DeliveryStatusBadge from "@/src/features/deliveries/components/DeliveryStatusBadge";

const DeliveryCard = ({
  delivery,
  onPress,
  onAction,
  processing,
}: {
  delivery: Delivery;
  onPress: () => void;
  onAction: (action: RiderAction) => void;
  processing: boolean;
}) => {
  const [expandedStatus, setExpandedStatus] = useState<Delivery["status"] | null>(null);

  const collapsedProductLimit = delivery.status === "offered" ? 3 : 1;
  const expanded = expandedStatus === delivery.status;
  const visibleItems = expanded
    ? delivery.items
    : delivery.items.slice(0, collapsedProductLimit);
  const canExpand = delivery.items.length > collapsedProductLimit;
  const ExpansionIcon = expanded ? ChevronUp : ChevronDown;
  const nextAction = nextDeliveryActions[delivery.status];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="rounded-lg border border-white-600 bg-white p-4"
    >
      <View className="mb-4 flex-row items-start justify-between gap-2">
        <Text className="flex-1 text-xl font-medium text-brandBlack-500">
          Order #{delivery.orderNumber || delivery.id}
        </Text>
        <DeliveryStatusBadge status={delivery.status} />
      </View>
      <View className="gap-3">
        <View className="flex-row items-center gap-3">
          {delivery.vendorImage ? (
            <Image
              source={{ uri: delivery.vendorImage }}
              className="h-8 w-8 rounded-full"
            />
          ) : (
            <View className="h-8 w-8 items-center justify-center rounded-full bg-surface">
              <Text className="text-xs font-medium text-brandBlack-500">
                {delivery.vendor[0]}
              </Text>
            </View>
          )}
          <Text className="flex-1 text-base font-medium text-brandBlack-500">
            {delivery.vendor}
          </Text>
        </View>
      </View>
      {visibleItems.map((item) => (
        <View key={item.id} className="mt-3 flex-row items-center gap-3">
          <DeliveryProductImage image={item.image} />
          <View className="flex-1">
            <Text className="text-base font-medium text-brandBlack-500">
              {item.name}
            </Text>
            <Text className="font-sans text-sm text-white-700">{item.unit}</Text>
            <Text className="font-sans text-base text-primary-500">
              {item.priceLabel}
            </Text>
          </View>
          <Text className="font-sans text-sm text-white-700">
            Qty: {item.quantity}
          </Text>
        </View>
      ))}
      {canExpand && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={(event) => {
            event.stopPropagation();
            setExpandedStatus(expanded ? null : delivery.status);
          }}
          className="mt-3 flex-row items-center justify-center gap-1 py-2"
        >
          <Text className="text-sm font-medium text-primary-500">
            {expanded ? "View Less" : "View More"}
          </Text>
          <ExpansionIcon size={16} color={themeColors.secondary} />
        </Pressable>
      )}
      {delivery.totalAmount && (
        <View className="mt-4 flex-row items-center justify-between gap-3">
          <Text className="text-lg font-medium text-brandBlack-500">
            Total Amount:
          </Text>
          <Text className="text-lg font-medium text-primary-500">
            {delivery.totalAmount}
          </Text>
        </View>
      )}
      <View className="mt-4 gap-2">
        <Text className="text-[15px] font-medium text-white-700">
          {formatDeliveryTime(delivery.createdAt)}
        </Text>
        {delivery.dropoffAddress ? (
          <View className="flex-row items-start gap-2">
            <MapPin size={18} color={themeColors.muted} strokeWidth={1.6} />
            <Text className="flex-1 font-sans text-sm text-white-700">
              {delivery.dropoffAddress}
            </Text>
          </View>
        ) : null}
      </View>
      {nextAction && (
        <View className="mt-4 flex-row gap-3">
          {delivery.status === "offered" && (
            <Pressable
              accessibilityRole="button"
              disabled={processing}
              onPress={(event) => {
                event.stopPropagation();
                onAction("decline");
              }}
              className="flex-1 items-center rounded-lg border border-white-600 py-3"
            >
              <Text className="font-medium text-brandBlack-500">Decline</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            disabled={processing}
            onPress={(event) => {
              event.stopPropagation();
              onAction(nextAction);
            }}
            className="flex-1 items-center rounded-lg bg-primary-500 py-3"
          >
            <Text className="font-semibold text-white">
              {deliveryActionCopy[nextAction].button}
            </Text>
          </Pressable>
        </View>
      )}
      {delivery.payment !== "Paid" && ["picked_up", "delivered"].includes(delivery.status) && (
        <Pressable
          accessibilityRole="button"
          disabled={processing}
          onPress={(event) => {
            event.stopPropagation();
            onAction("paid");
          }}
          className="mt-3 items-center rounded-lg border border-primary-500 py-3"
        >
          <Text className="font-medium text-primary-500">Mark payment received</Text>
        </Pressable>
      )}
    </Pressable>
  );
};

export default DeliveryCard;
