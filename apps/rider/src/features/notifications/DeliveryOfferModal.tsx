import { Minus } from "lucide-react-native";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themeColors } from "@palenque/design-tokens";
import DeliveryActionModal from "@/src/features/deliveries/components/DeliveryActionModal";
import DeliveryCard from "@/src/features/deliveries/components/DeliveryCard";
import DeliveryOfferActions from "@/src/features/deliveries/components/DeliveryOfferActions";
import { useDeliveryActionConfirmation } from "@/src/features/deliveries/hooks/modals/useDeliveryActionConfirmation";
import { useDeliveryOfferCountdown } from "@/src/features/notifications/hooks/modals/useDeliveryOfferCountdown";
import type { useDeliveryOffer } from "@/src/features/notifications/useDeliveryOffer";

export function DeliveryOfferModal({
  offer,
}: {
  offer: NonNullable<ReturnType<typeof useDeliveryOffer>>;
}) {
  const actions = useDeliveryActionConfirmation();
  const confirming = Boolean(actions.confirmation);
  const seconds = useDeliveryOfferCountdown(
    offer.visible,
    offer.processing,
    offer.minimize,
    confirming,
  );

  return (
    <Modal
      transparent
      animationType="fade"
      visible={offer.visible && (offer.processing || confirming || seconds > 0)}
      onRequestClose={confirming ? actions.dismiss : offer.minimize}
    >
      <SafeAreaView
        className="flex-1 items-center justify-center bg-black/50 px-4 py-3"
        accessibilityElementsHidden={confirming}
        importantForAccessibility={confirming ? "no-hide-descendants" : "auto"}
        pointerEvents={confirming ? "none" : "auto"}
      >
        <Pressable
          accessibilityElementsHidden
          importantForAccessibility="no"
          className="absolute inset-0"
          onPress={offer.minimize}
        />
        <View
          accessibilityViewIsModal
          className="max-h-[95%] w-full max-w-md rounded-xl bg-surface p-4"
        >
          <View className="mb-3 flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-lg font-semibold text-brandBlack-500">
                New delivery request
              </Text>
              {offer.processing ? (
                <ActivityIndicator
                  accessibilityLabel="Updating delivery request"
                  className="self-start"
                  color={themeColors.primary}
                  size="small"
                />
              ) : (
                <Text className="font-sans text-sm text-white-700">
                  Minimizes in {seconds}s
                </Text>
              )}
            </View>
            <Pressable
              accessibilityLabel="Minimize delivery request"
              accessibilityRole="button"
              className="rounded-lg border border-white-600 bg-white p-3"
              onPress={offer.minimize}
            >
              <Minus color={themeColors.text} size={20} />
            </Pressable>
          </View>
          {offer.error ? (
            <Text
              accessibilityLiveRegion="polite"
              className="mb-3 font-sans text-sm text-danger"
            >
              {offer.error}
            </Text>
          ) : null}
          <ScrollView
            style={{ flexGrow: 0, flexShrink: 1 }}
            showsVerticalScrollIndicator={false}
          >
            <DeliveryCard
              delivery={offer.delivery}
              onPress={
                offer.processing ? undefined : () => void offer.openDetails()
              }
              processing={offer.processing}
            />
          </ScrollView>
          <View className="mt-3">
            <DeliveryOfferActions
              onAction={(action) =>
                actions.request(offer.delivery, action, () => {
                  void offer.respond(action);
                })
              }
              processing={offer.processing}
            />
          </View>
        </View>
      </SafeAreaView>

      {/* Modals */}
      <DeliveryActionModal actions={actions} inline />
    </Modal>
  );
}
