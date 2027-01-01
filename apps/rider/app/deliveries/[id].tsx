import { ArrowLeft, MapPin } from "lucide-react-native";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themeColors } from "@palenque/design-tokens";
import { deliveryActionCopy } from "@/src/features/deliveries/deliveryActionCopy";
import { formatDeliveryTime } from "@/src/features/deliveries/deliveryData";
import DeliveryActionModal from "@/src/features/deliveries/components/DeliveryActionModal";
import DeliveryProductImage from "@/src/features/deliveries/components/DeliveryProductImage";
import DeliveryStatusBadge from "@/src/features/deliveries/components/DeliveryStatusBadge";
import useDeliveryDetails from "@/src/features/deliveries/useDeliveryDetails";

const DeliveryDetailsScreen = () => {
  const details = useDeliveryDetails();
  const delivery = details.delivery;

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top", "bottom"]}>
      <View className="flex-row items-center gap-3 border-b border-white-600 bg-white px-4 pb-5 pt-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          onPress={details.handleBack}
        >
          <ArrowLeft size={24} color={themeColors.text} />
        </Pressable>
        <Text className="text-xl font-bold text-brandBlack-500">
          Delivery details
        </Text>
      </View>
      {details.detailLoading && !delivery ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={themeColors.primary} />
        </View>
      ) : delivery ? (
        <>
          <ScrollView
            contentContainerClassName="gap-4 px-4 py-4"
            showsVerticalScrollIndicator={false}
          >
            <View className="gap-2 rounded-lg border border-white-600 bg-white p-4">
              <Text className="text-xl font-medium text-brandBlack-500">
                Order #{delivery.orderNumber || delivery.id}
              </Text>
              <Text className="font-sans text-base text-white-700">
                {formatDeliveryTime(delivery.createdAt)}
              </Text>
              <View className="self-start">
                <DeliveryStatusBadge status={delivery.status} />
              </View>
            </View>
            <View className="gap-4 rounded-lg border border-white-600 bg-white p-4">
              <Text className="text-lg font-medium text-brandBlack-500">
                Route
              </Text>
              <View className="gap-2">
                <View className="min-h-5 justify-center">
                  <Text className="font-sans text-xs text-white-700">Pickup from</Text>
                </View>
                <View className="flex-row items-start gap-3">
                  {delivery.vendorImage ? (
                    <Image
                      source={{ uri: delivery.vendorImage }}
                      className="h-10 w-10 rounded-full"
                    />
                  ) : (
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-surface">
                      <Text className="font-medium text-brandBlack-500">
                        {delivery.vendor[0]}
                      </Text>
                    </View>
                  )}
                  <View className="flex-1">
                    <Text className="text-base font-medium text-brandBlack-500">
                      {delivery.vendor}
                    </Text>
                    <Text className="font-sans text-sm text-white-700">
                      {delivery.pickupAddress}
                    </Text>
                  </View>
                </View>
              </View>
              <View className="gap-2">
                <View className="flex-row items-center gap-2">
                  <MapPin size={20} color={themeColors.primary} />
                  <Text className="font-sans text-xs text-white-700">
                    Deliver to
                  </Text>
                </View>
                <View className="flex-row items-start gap-3">
                  {details.customerImage ? (
                    <Image
                      source={{ uri: details.customerImage }}
                      className="h-10 w-10 rounded-full"
                    />
                  ) : (
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-surface">
                      <Text className="font-medium text-brandBlack-500">
                        {delivery.customerInitials}
                      </Text>
                    </View>
                  )}
                  <View className="flex-1">
                    <Text className="text-base font-medium text-brandBlack-500">
                      {delivery.customer}
                    </Text>
                    <Text className="font-sans text-sm text-white-700">
                      {delivery.dropoffAddress}
                    </Text>
                    {delivery.phone ? (
                      <Text className="font-sans text-sm text-white-700">
                        {delivery.phone}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </View>
            </View>
            <View className="gap-3 rounded-lg border border-white-600 bg-white p-4">
              <Text className="text-lg font-medium text-brandBlack-500">
                Order items
              </Text>
              {delivery.items.map((item) => (
                <View key={item.id} className="flex-row items-center gap-3">
                  <DeliveryProductImage image={item.image} />
                  <View className="flex-1">
                    <Text className="font-sans text-base text-brandBlack-500">
                      {item.name}
                    </Text>
                    <Text className="font-sans text-sm text-primary-500">
                      {item.priceLabel}
                    </Text>
                  </View>
                  <Text className="font-sans text-sm text-white-700">
                    {item.quantity} {item.unit}
                  </Text>
                </View>
              ))}
              <View className="flex-row justify-between border-t border-white-600 pt-3">
                <Text className="font-sans text-sm text-white-700">Subtotal</Text>
                <Text className="font-sans text-sm text-brandBlack-500">
                  {delivery.subtotal}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="font-sans text-sm text-white-700">Delivery fee</Text>
                <Text className="font-sans text-sm text-brandBlack-500">{delivery.deliveryFee}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="font-medium text-brandBlack-500">
                  Order total
                </Text>
                <Text className="font-semibold text-primary-500">
                  {delivery.totalAmount}
                </Text>
              </View>
            </View>
            <View className="gap-3 rounded-lg border border-white-600 bg-white p-4">
              <Text className="text-lg font-medium text-brandBlack-500">
                Payment method
              </Text>
              <Text className="font-sans text-sm text-white-700">
                {delivery.payment}
              </Text>
              {delivery.payment !== "Paid" &&
                ["picked_up", "delivered"].includes(delivery.status) && (
                  <Pressable
                    disabled={details.processing}
                    onPress={() => details.handleAction("paid")}
                    className="rounded-lg border border-primary-500 p-3"
                  >
                    <Text className="text-center font-medium text-primary-500">
                      Mark payment received
                    </Text>
                  </Pressable>
                )}
            </View>
            {details.timeline.length > 0 && (
              <View className="gap-3 rounded-lg border border-white-600 bg-white p-4">
                <Text className="text-lg font-medium text-brandBlack-500">
                  Delivery timeline
                </Text>
                {details.timeline.map((event) => (
                  <View key={event.label} className="flex-row flex-wrap justify-between gap-x-3">
                    <Text className="font-sans text-sm text-white-700">
                      {event.label}
                    </Text>
                    <Text className="font-sans text-sm text-brandBlack-500">
                      {event.time}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
          {details.nextAction && (
            <View className="flex-row gap-3 border-t border-white-600 bg-white px-4 py-4">
              {delivery.status === "offered" && (
                <Pressable
                  accessibilityRole="button"
                  disabled={details.processing}
                  onPress={() => details.handleAction("decline")}
                  className="flex-1 items-center rounded-lg border border-white-600 bg-white py-3"
                >
                  <Text className="text-base font-medium text-brandBlack-500">
                    Decline
                  </Text>
                </Pressable>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={details.processing}
                onPress={() => {
                  if (details.nextAction) details.handleAction(details.nextAction);
                }}
                className="flex-1 items-center rounded-lg bg-primary-500 py-3"
              >
                <Text className="text-base font-semibold text-white">
                  {deliveryActionCopy[details.nextAction].button}
                </Text>
              </Pressable>
            </View>
          )}
        </>
      ) : (
        <Text className="p-4 font-sans text-base text-white-700">
          {details.error || "Delivery not found."}
        </Text>
      )}

      {/* Modals */}
      {delivery && <DeliveryActionModal actions={details.actions} />}
    </SafeAreaView>
  );
};

export default DeliveryDetailsScreen;
