import React from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { themeColors } from "@/src/constants/theme";
import { useOptionBottomSheet } from "@/src/hooks/modals/useOptionBottomSheet";

type OptionBottomSheetProps<Option> = {
  visible: boolean;
  title: string;
  items: Option[];
  selectedId?: number | string | null;
  onClose: () => void;
  onDismiss?: () => void;
  onSelect: (item: Option) => void;
  keyExtractor: (item: Option) => number | string;
  labelExtractor: (item: Option) => string;
  descriptionExtractor?: (item: Option) => string | undefined;
  isItemDisabled?: (item: Option) => boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  emptyText?: string;
};

export const OptionBottomSheet = <Option,>(
  props: OptionBottomSheetProps<Option>,
) => {
  const sheet = useOptionBottomSheet({
    visible: props.visible,
    onClose: props.onClose,
    onDismiss: props.onDismiss,
  });
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={sheet.mounted}
      transparent
      animationType="none"
      onRequestClose={sheet.handleClose}
      onDismiss={sheet.handleDismiss}
      statusBarTranslucent
    >
      <View className="flex-1 justify-end">
        <Animated.View
          className="absolute inset-0 bg-black/40"
          style={{ opacity: sheet.opacity }}
        >
          <Pressable
            className="flex-1"
            onPress={sheet.handleClose}
            accessibilityRole="button"
            accessibilityLabel={`Close ${props.title}`}
          />
        </Animated.View>
        <Animated.View
          className="max-h-[70%] rounded-t-3xl bg-white"
          style={{
            paddingBottom: Math.max(insets.bottom, 16),
            transform: [{ translateY: sheet.translateY }],
          }}
          onLayout={sheet.handleLayout}
          accessibilityViewIsModal
        >
          <View className="px-4 pb-4">
            <View
              {...sheet.panHandlers}
              collapsable={false}
              className="pt-3 pb-4"
            >
              <View className="h-1 w-10 self-center rounded-full bg-border" />
            </View>
            <View className="flex-row items-center justify-between gap-4">
              <View
                {...sheet.panHandlers}
                collapsable={false}
                className="flex-1"
              >
                <Text
                  accessibilityRole="header"
                  className="text-lg font-semibold text-ink"
                >
                  {props.title}
                </Text>
              </View>
              <Pressable
                onPress={sheet.handleClose}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={`Close ${props.title}`}
              >
                <Ionicons name="close" size={24} color={themeColors.muted} />
              </Pressable>
            </View>
          </View>
          {props.loading ? (
            <ActivityIndicator
              className="py-8"
              color={themeColors.primary}
              accessibilityLabel="Loading options"
            />
          ) : props.error ? (
            <View className="px-4 py-5">
              <Text
                accessibilityRole="alert"
                className="font-sans text-sm text-danger"
              >
                {props.error}
              </Text>
              {props.onRetry ? (
                <Pressable onPress={props.onRetry} className="mt-3 py-2">
                  <Text className="font-medium text-primary-500">
                    Try again
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <FlatList
              className="grow-0 shrink"
              data={props.items}
              keyExtractor={(item) => String(props.keyExtractor(item))}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    if (!props.isItemDisabled?.(item)) props.onSelect(item);
                  }}
                  disabled={props.isItemDisabled?.(item)}
                  accessibilityRole="radio"
                  accessibilityState={{
                    selected: props.keyExtractor(item) === props.selectedId,
                    disabled: props.isItemDisabled?.(item) ?? false,
                  }}
                  className="min-h-14 flex-row items-center gap-3 border-t border-border px-4 py-4"
                >
                  <View className="flex-1">
                    <Text
                      className={`font-sans text-base ${props.isItemDisabled?.(item) ? "text-muted" : "text-ink"}`}
                    >
                      {props.labelExtractor(item)}
                    </Text>
                    {props.descriptionExtractor?.(item) ? (
                      <Text className="mt-1 font-sans text-sm text-muted">
                        {props.descriptionExtractor(item)}
                      </Text>
                    ) : null}
                  </View>
                  {props.keyExtractor(item) === props.selectedId ? (
                    <Ionicons
                      name="checkmark"
                      size={22}
                      color={themeColors.primary}
                    />
                  ) : null}
                </Pressable>
              )}
              ListEmptyComponent={
                <Text className="px-4 py-6 font-sans text-base text-muted">
                  {props.emptyText ?? "No options available right now."}
                </Text>
              }
            />
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};
