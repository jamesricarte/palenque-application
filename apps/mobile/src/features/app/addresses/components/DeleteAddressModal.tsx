import { ActivityIndicator, Modal, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import { useDeleteAddress } from "@/src/features/app/addresses/hooks/modals/useDeleteAddress";
import type { SavedAddress } from "@/src/features/app/addresses/types";
import { formatAddress } from "@/src/features/app/checkout/address";

type DeleteAddressModalProps = {
  address: SavedAddress;
  userId: string;
  onClose: () => void;
  onDeleted: (addressId: number) => void;
};

export const DeleteAddressModal = (props: DeleteAddressModalProps) => {
  const deletion = useDeleteAddress(
    props.address.id,
    props.userId,
    props.onDeleted,
  );

  return (
    <Modal
      transparent
      animationType="fade"
      visible
      onRequestClose={deletion.deleting ? undefined : props.onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel address deletion"
          className="absolute inset-0"
          onPress={props.onClose}
          disabled={deletion.deleting}
        />
        <View
          accessibilityViewIsModal
          className="w-full max-w-md gap-4 rounded-lg bg-white p-5"
        >
          <Text className="text-xl font-bold text-ink">Delete address?</Text>
          <Text className="font-sans text-base leading-6 text-muted">
            {formatAddress(props.address)}
          </Text>
          {deletion.error ? (
            <Text
              accessibilityRole="alert"
              className="font-sans text-sm text-danger"
            >
              {deletion.error}
            </Text>
          ) : null}
          <View className="flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              className="min-h-14 flex-1 items-center justify-center rounded-lg border border-border px-3"
              disabled={deletion.deleting}
              onPress={props.onClose}
            >
              <Text className="text-base font-semibold text-ink">Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              className="min-h-14 flex-1 items-center justify-center rounded-lg bg-danger px-3"
              disabled={deletion.deleting}
              onPress={deletion.confirm}
            >
              {deletion.deleting ? (
                <ActivityIndicator color={themeColors.white} />
              ) : (
                <Text className="text-base font-semibold text-white">
                  Delete
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
