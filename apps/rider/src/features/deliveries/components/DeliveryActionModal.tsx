import { Modal, Pressable, Text, View } from "react-native";

import type { useDeliveryActionConfirmation } from "@/src/features/deliveries/hooks/modals/useDeliveryActionConfirmation";

const DeliveryActionModal = ({
  actions,
  inline = false,
}: {
  actions: ReturnType<typeof useDeliveryActionConfirmation>;
  inline?: boolean;
}) => {
  const confirmation = actions.confirmation;

  if (!confirmation) return null;

  const content = (
    <View
      className={`${inline ? "absolute inset-0" : "flex-1"} items-center justify-center bg-black/50 px-5`}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss confirmation"
        className="absolute inset-0"
        onPress={actions.dismiss}
      />
      <View
        accessibilityViewIsModal
        className="w-full max-w-md gap-4 rounded-lg bg-white p-5"
      >
        <Text className="text-xl font-bold text-brandBlack-500">
          {confirmation.title}
        </Text>
        <Text className="font-sans text-base leading-6 text-white-700">
          {confirmation.message}
        </Text>
        <View className="flex-row gap-3">
          {confirmation.button !== "OK" && (
            <Pressable
              accessibilityRole="button"
              className="min-h-14 flex-1 items-center justify-center rounded-lg border border-white-600 px-3"
              onPress={actions.dismiss}
            >
              <Text className="text-base font-semibold text-brandBlack-500">
                Cancel
              </Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            className={`min-h-14 flex-1 items-center justify-center rounded-lg px-3 ${confirmation.destructive ? "bg-danger" : "bg-primary-500"}`}
            onPress={actions.confirm}
          >
            <Text className="text-center text-base font-semibold text-white">
              {confirmation.button}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );

  if (inline) return content;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={actions.dismiss}>
      {content}
    </Modal>
  );
};

export default DeliveryActionModal;
