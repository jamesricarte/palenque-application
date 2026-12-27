import { Minus, Plus, X } from "lucide-react-native";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { themeColors } from "@palenque/design-tokens";

import { useProfileImageCrop } from "@/src/features/profile/hooks/modals/useProfileImageCrop";
import type {
  CropImage,
  SelectedImage,
} from "@/src/features/profile/types/profileImage";

type Props = {
  image: CropImage | null;
  onCancel: () => void;
  onCrop: (image: SelectedImage) => void;
};

export const ProfileImageCropModal = (props: Props) => {
  const crop = useProfileImageCrop(props);

  return (
    <Modal
      visible={!!props.image}
      transparent
      animationType="fade"
      onRequestClose={crop.cancel}
      statusBarTranslucent
    >
      <View className="flex-1 justify-center bg-black/70 px-6">
        <Pressable
          className="absolute inset-0"
          onPress={crop.cancel}
          accessibilityRole="button"
          accessibilityLabel="Cancel crop"
        />
        <View
          accessibilityViewIsModal
          className="w-full max-w-md self-center rounded-lg bg-white p-4"
        >
          <View className="mb-4 flex-row items-center justify-between">
            <Text
              accessibilityRole="header"
              className="font-semibold text-lg text-ink"
            >
              Crop profile photo
            </Text>
            <Pressable
              onPress={crop.cancel}
              accessibilityRole="button"
              accessibilityLabel="Cancel crop"
              hitSlop={12}
            >
              <X size={24} color={themeColors.muted} />
            </Pressable>
          </View>

          <View
            className="self-center overflow-hidden rounded-lg bg-surface"
            style={{ width: crop.viewport, height: crop.viewport }}
            {...crop.panHandlers}
          >
            {props.image && crop.display ? (
              <Image
                source={{ uri: props.image.uri }}
                style={{
                  position: "absolute",
                  width: crop.display.width,
                  height: crop.display.height,
                  left:
                    (crop.viewport - crop.display.width) / 2 + crop.position.x,
                  top:
                    (crop.viewport - crop.display.height) / 2 + crop.position.y,
                }}
              />
            ) : !crop.error ? (
              <ActivityIndicator
                className="flex-1"
                color={themeColors.primary}
              />
            ) : null}
            <View
              pointerEvents="none"
              className="absolute inset-0 border-2 border-white/80"
            />
          </View>

          <Text className="mt-3 text-center font-sans text-sm text-muted">
            Drag to position your photo. Use the controls to zoom.
          </Text>
          <View className="my-4 flex-row items-center justify-center gap-6">
            <Pressable
              onPress={() => crop.changeZoom(-1)}
              disabled={!crop.display || crop.saving || crop.zoom <= 1}
              accessibilityRole="button"
              accessibilityLabel="Zoom out"
              className="h-11 w-11 items-center justify-center rounded-full border border-border"
            >
              <Minus size={22} color={themeColors.text} />
            </Pressable>
            <Text className="font-medium text-ink">
              {Math.round(crop.zoom * 100)}%
            </Text>
            <Pressable
              onPress={() => crop.changeZoom(1)}
              disabled={!crop.display || crop.saving || crop.zoom >= 3}
              accessibilityRole="button"
              accessibilityLabel="Zoom in"
              className="h-11 w-11 items-center justify-center rounded-full border border-border"
            >
              <Plus size={22} color={themeColors.text} />
            </Pressable>
          </View>
          {!!crop.error && (
            <Text
              accessibilityRole="alert"
              className="mb-3 text-sm text-danger"
            >
              {crop.error}
            </Text>
          )}
          <Pressable
            onPress={() => void crop.crop()}
            disabled={!crop.display || crop.saving}
            accessibilityRole="button"
            accessibilityLabel="Use crop"
            className="min-h-14 items-center justify-center rounded-lg bg-primary-500"
          >
            {crop.saving ? (
              <ActivityIndicator color={themeColors.white} />
            ) : (
              <Text className="font-semibold text-base text-white">
                Use crop
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};
