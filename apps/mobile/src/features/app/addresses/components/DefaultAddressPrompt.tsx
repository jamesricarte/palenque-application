import { ActivityIndicator, Modal, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import { useDefaultAddressPrompt } from "@/src/features/app/addresses/hooks/modals/useDefaultAddressPrompt";

type DefaultAddressPromptProps = {
  address: string;
  saving: boolean;
  error: string;
  onConfirm: () => Promise<void> | undefined;
  onClose: () => void;
};

export const DefaultAddressPrompt = (props: DefaultAddressPromptProps) => {
  const prompt = useDefaultAddressPrompt(
    props.saving,
    props.onConfirm,
    props.onClose,
  );

  return (
    <Modal
      transparent
      animationType="fade"
      visible
      onRequestClose={prompt.close}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel default address replacement"
          className="absolute inset-0"
          onPress={prompt.close}
          disabled={props.saving}
        />
        <View
          accessibilityViewIsModal
          className="w-full max-w-md gap-4 rounded-lg bg-white p-5"
        >
          <Text className="text-xl font-bold text-ink">
            Change default address?
          </Text>
          <Text className="font-sans text-base leading-6 text-muted">
            You already have a default delivery address:
          </Text>
          <View className="rounded-lg bg-surface p-3">
            <Text className="font-sans text-base leading-6 text-ink">
              {props.address}
            </Text>
          </View>
          <Text className="font-sans text-base leading-6 text-muted">
            Continue to save this address as your default? Your previous address
            will stay saved and will no longer be the default.
          </Text>
          {props.error ? (
            <Text
              accessibilityRole="alert"
              className="font-sans text-sm text-danger"
            >
              {props.error}
            </Text>
          ) : null}
          <View className="flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              className="min-h-14 flex-1 items-center justify-center rounded-lg border border-border px-3"
              disabled={props.saving}
              onPress={prompt.close}
            >
              <Text className="text-base font-semibold text-ink">Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: props.saving }}
              className="min-h-14 flex-1 items-center justify-center rounded-lg bg-primary-500 px-3"
              disabled={props.saving}
              onPress={prompt.confirm}
            >
              {props.saving ? (
                <ActivityIndicator color={themeColors.white} />
              ) : (
                <Text className="text-base font-semibold text-white">
                  Continue
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
