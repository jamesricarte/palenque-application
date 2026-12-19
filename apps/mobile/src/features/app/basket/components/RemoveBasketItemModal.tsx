import { Modal, Pressable, Text, View } from "react-native";

type RemoveBasketItemModalProps = {
  name: string | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export const RemoveBasketItemModal = (props: RemoveBasketItemModalProps) => (
  <Modal
    animationType="fade"
    onRequestClose={props.onCancel}
    transparent
    visible={props.name !== null}
  >
    <View className="flex-1 items-center justify-center bg-black/50 px-5">
      <Pressable
        accessibilityLabel="Cancel removal"
        accessibilityRole="button"
        className="absolute inset-0"
        onPress={props.onCancel}
      />
      <View
        accessibilityViewIsModal
        className="w-full max-w-md gap-3 rounded-lg bg-white p-5"
      >
        <Text accessibilityRole="header" className="text-xl font-bold text-ink">
          Remove this item?
        </Text>
        <Text className="font-sans text-base text-muted">
          {props.name} will be removed from your basket.
        </Text>
        <View className="mt-2 flex-row gap-2">
          <Pressable
            accessibilityRole="button"
            className="min-h-14 flex-1 items-center justify-center rounded-lg border border-border px-3"
            onPress={props.onCancel}
          >
            <Text className="text-base font-semibold text-ink">Keep item</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            className="min-h-14 flex-1 items-center justify-center rounded-lg bg-primary-500 px-3"
            onPress={props.onConfirm}
          >
            <Text className="text-base font-semibold text-white">Remove</Text>
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>
);
