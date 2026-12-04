import React from "react";
import { ActivityIndicator, Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { themeColors } from "@/src/constants/theme";
import { useDeleteProduct } from "@/src/features/app/vendor-products/hooks/modals/useDeleteProduct";

type DeleteProductModalProps = {
  productId: number;
  productName: string;
  visible: boolean;
  onClose: () => void;
  onDeleted: () => void;
};

const DeleteProductModal = (props: DeleteProductModalProps) => {
  const deletion = useDeleteProduct(props);

  return (
    <Modal
      visible={props.visible}
      transparent
      animationType="fade"
      onRequestClose={deletion.handleClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-5">
        <Pressable
          className="absolute inset-0"
          onPress={deletion.handleClose}
          accessibilityLabel="Cancel product deletion"
          disabled={deletion.deleting}
        />
        <View
          accessibilityViewIsModal
          className="w-full max-w-md rounded-2xl bg-white p-5"
        >
          <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-red-50">
            <Ionicons
              name="trash-outline"
              size={24}
              color={themeColors.danger}
            />
          </View>
          <Text className="text-xl font-semibold text-ink">
            Delete this product?
          </Text>
          <Text className="mt-3 font-sans text-sm leading-6 text-muted">
            {props.productName} will be removed from your store. This cannot be
            undone.
          </Text>
          {deletion.error ? (
            <Text
              accessibilityRole="alert"
              className="mt-3 font-sans text-sm leading-5 text-danger"
            >
              {deletion.error}
            </Text>
          ) : null}
          <View className="mt-5 flex-row gap-3">
            <Pressable
              onPress={deletion.handleClose}
              disabled={deletion.deleting}
              className="flex-1 items-center rounded-lg border border-border py-3"
            >
              <Text className="font-medium text-ink">Keep product</Text>
            </Pressable>
            <Pressable
              onPress={deletion.handleConfirm}
              disabled={deletion.deleting}
              className={`flex-1 items-center rounded-lg bg-danger py-3 ${deletion.deleting ? "opacity-60" : ""}`}
            >
              {deletion.deleting ? (
                <ActivityIndicator color={themeColors.white} />
              ) : (
                <Text className="font-medium text-white">Delete product</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default DeleteProductModal;
