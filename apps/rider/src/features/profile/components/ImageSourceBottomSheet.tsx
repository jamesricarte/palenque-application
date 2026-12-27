import { X } from "lucide-react-native";
import { Animated, Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { themeColors } from "@palenque/design-tokens";

import { imageSources } from "@/src/features/profile/constants/profileImage";
import { useImageSourceBottomSheet } from "@/src/features/profile/hooks/modals/useImageSourceBottomSheet";
import type { ImageSource } from "@/src/features/profile/types/profileImage";

type ImageSourceBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (source: ImageSource) => void | Promise<void>;
};

export const ImageSourceBottomSheet = (props: ImageSourceBottomSheetProps) => {
  const sheet = useImageSourceBottomSheet(props);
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
            accessibilityLabel="Close image sources"
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          className="rounded-t-3xl bg-white"
          onLayout={sheet.handleLayout}
          style={{
            paddingBottom: Math.max(insets.bottom, 16),
            transform: [{ translateY: sheet.translateY }],
          }}
        >
          <View className="px-4 pb-4">
            <View
              {...sheet.panHandlers}
              collapsable={false}
              className="pb-4 pt-3"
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
                  className="font-semibold text-lg text-ink"
                >
                  Choose image source
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close image sources"
                onPress={sheet.handleClose}
                hitSlop={12}
              >
                <X size={24} color={themeColors.muted} />
              </Pressable>
            </View>
          </View>
          {imageSources.map((source) => (
            <Pressable
              key={source.id}
              accessibilityRole="button"
              className="min-h-14 justify-center border-t border-border px-4 py-4"
              onPress={() => sheet.handleSelect(source.id)}
            >
              <Text className="font-sans text-base text-ink">{source.label}</Text>
            </Pressable>
          ))}
        </Animated.View>
      </View>
    </Modal>
  );
};
