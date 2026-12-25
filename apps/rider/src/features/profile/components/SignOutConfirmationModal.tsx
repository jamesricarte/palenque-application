import { ActivityIndicator, Modal, Pressable, Text, View } from "react-native";
import { themeColors } from "@palenque/design-tokens";

import useSignOutConfirmation from "@/src/features/profile/hooks/modals/useSignOutConfirmation";

export default function SignOutConfirmationModal({
  onClose,
}: {
  onClose: () => void;
}) {
  const confirmation = useSignOutConfirmation(onClose);

  return (
    <Modal
      transparent
      animationType="fade"
      visible
      onRequestClose={confirmation.loading ? undefined : onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss confirmation"
          className="absolute inset-0"
          disabled={confirmation.loading}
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
            Sign out?
          </Text>
          <Text className="font-sans text-base leading-6 text-muted">
            Signing out takes you offline for deliveries.
          </Text>
          {confirmation.error ? (
            <Text
              accessibilityRole="alert"
              className="font-sans text-sm text-danger"
            >
              {confirmation.error}
            </Text>
          ) : null}
          <View className="flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              className="min-h-14 flex-1 items-center justify-center rounded-lg border border-border px-3"
              disabled={confirmation.loading}
              onPress={onClose}
            >
              <Text className="text-base font-semibold text-ink">Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              accessibilityState={{ busy: confirmation.loading }}
              className="min-h-14 flex-1 items-center justify-center rounded-lg bg-primary-500 px-3"
              disabled={confirmation.loading}
              onPress={confirmation.confirm}
            >
              {confirmation.loading ? (
                <ActivityIndicator color={themeColors.white} />
              ) : (
                <Text className="text-base font-semibold text-white">
                  Sign out
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
