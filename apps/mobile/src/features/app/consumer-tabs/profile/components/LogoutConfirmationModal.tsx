import { Modal, Pressable, Text, View } from "react-native";

type LogoutConfirmationModalProps = {
  onClose: () => void;
  onConfirm: () => void;
};

export function LogoutConfirmationModal({
  onClose,
  onConfirm,
}: LogoutConfirmationModalProps) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/50 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss logout confirmation"
          className="absolute inset-0"
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          className="w-full max-w-md gap-4 rounded-lg bg-white p-5"
        >
          <Text
            accessibilityRole="header"
            className="text-xl font-bold text-ink"
          >
            Logout?
          </Text>
          <Text className="font-sans text-base leading-6 text-muted">
            You can log back in with your mobile number.
          </Text>
          <View className="flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              className="min-h-14 flex-1 items-center justify-center rounded-lg border border-border px-3"
              onPress={onClose}
            >
              <Text className="text-base font-semibold text-ink">Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              className="min-h-14 flex-1 items-center justify-center rounded-lg bg-primary-500 px-3"
              onPress={onConfirm}
            >
              <Text className="text-base font-semibold text-white">Logout</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
