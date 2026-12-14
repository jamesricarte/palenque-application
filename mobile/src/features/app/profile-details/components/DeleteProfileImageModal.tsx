import React from "react";
import { ActivityIndicator, Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { themeColors } from "@/src/constants/theme";

type DeleteProfileImageModalProps = {
  visible: boolean;
  busy: boolean;
  error: string;
  onCancel: () => void;
  onDelete: () => void;
};

export const DeleteProfileImageModal = (
  props: DeleteProfileImageModalProps,
) => (
  <Modal
    visible={props.visible}
    transparent
    animationType="fade"
    onRequestClose={props.busy ? undefined : props.onCancel}
  >
    <View className="flex-1 items-center justify-center px-6">
      <Pressable
        className="absolute inset-0 bg-black/40"
        onPress={props.onCancel}
        disabled={props.busy}
        accessibilityRole="button"
        accessibilityLabel="Close remove photo confirmation"
      />
      <View className="w-full rounded-lg bg-white p-5">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-red-50">
          <Ionicons name="trash-outline" size={24} color={themeColors.danger} />
        </View>
        <Text className="mt-4 font-semibold text-lg text-ink">
          Remove profile photo?
        </Text>
        <Text className="mt-2 font-sans text-base text-muted">
          Your initials will show in place of your photo.
        </Text>
        {props.error ? (
          <Text
            accessibilityRole="alert"
            className="mt-3 font-sans text-sm text-danger"
          >
            {props.error}
          </Text>
        ) : null}
        <View className="mt-5 flex-row gap-3">
          <Pressable
            onPress={props.onCancel}
            disabled={props.busy}
            className="min-h-12 flex-1 items-center justify-center rounded-lg border border-border"
          >
            <Text className="font-medium text-ink">Cancel</Text>
          </Pressable>
          <Pressable
            onPress={props.onDelete}
            disabled={props.busy}
            className="min-h-12 flex-1 items-center justify-center rounded-lg bg-danger"
          >
            {props.busy ? (
              <ActivityIndicator color={themeColors.white} />
            ) : (
              <Text className="font-semibold text-white">Remove</Text>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>
);
