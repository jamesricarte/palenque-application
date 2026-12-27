import { Camera, Check, Trash2, X } from "lucide-react-native";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";

import { themeColors } from "@palenque/design-tokens";
import type { useProfilePhoto } from "@/src/features/profile/useProfilePhoto";

type ProfilePhotoProps = {
  initials: string;
  photo: ReturnType<typeof useProfilePhoto>;
};

export function ProfilePhoto({ initials, photo }: ProfilePhotoProps) {
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose profile photo"
        className="relative"
        disabled={photo.hasPreview || photo.busy}
        onPress={photo.openSource}
      >
        {photo.imageUri ? (
          <Image
            source={{ uri: photo.imageUri }}
            className="h-20 w-20 rounded-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-20 w-20 items-center justify-center rounded-full border-2 border-primary-100 bg-primary-50">
            <Text className="text-2xl font-bold text-primary-500">
              {initials}
            </Text>
          </View>
        )}
        {photo.hasPreview ? null : (
          <View className="absolute -bottom-1 -right-1 h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-primary-500">
            <Camera size={15} color={themeColors.white} />
          </View>
        )}
      </Pressable>

      {photo.hasPreview ? (
        <View className="mt-3 items-center">
          <Text className="font-sans text-sm text-muted">
            Preview your new profile photo
          </Text>
          <View className="mt-2 flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel new photo"
              className="h-11 w-11 items-center justify-center rounded-full border border-border"
              disabled={photo.busy}
              onPress={photo.cancelPreview}
            >
              <X size={22} color={themeColors.muted} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save new photo"
              className="h-11 w-11 items-center justify-center rounded-full bg-primary-500"
              disabled={photo.busy}
              onPress={photo.approvePhoto}
            >
              {photo.busy ? (
                <ActivityIndicator color={themeColors.white} />
              ) : (
                <Check size={22} color={themeColors.white} />
              )}
            </Pressable>
          </View>
        </View>
      ) : photo.hasPhoto ? (
        <Pressable
          accessibilityRole="button"
          className="mt-2 min-h-11 flex-row items-center gap-2"
          disabled={photo.busy}
          onPress={photo.openRemove}
        >
          <Trash2 size={15} color={themeColors.danger} />
          <Text className="text-sm font-medium text-danger">Remove photo</Text>
        </Pressable>
      ) : null}

      {photo.error && !photo.removeOpen ? (
        <Text
          accessibilityRole="alert"
          className="mt-3 text-center font-sans text-sm text-danger"
        >
          {photo.error}
        </Text>
      ) : null}
    </>
  );
}
