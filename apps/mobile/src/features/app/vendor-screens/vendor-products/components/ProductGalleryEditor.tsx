import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { Plus, X } from "lucide-react-native";

import { themeColors } from "@/src/constants/theme";
import type { useProductGallery } from "@/src/features/app/vendor-screens/vendor-products/useProductGallery";
import { ImageSourceBottomSheet } from "@/src/components/ui/ImageSourceBottomSheet";

export const ProductGalleryEditor = ({
  gallery,
  disabled,
}: {
  gallery: ReturnType<typeof useProductGallery>;
  disabled: boolean;
}) => (
  <View className="mb-4 gap-3 rounded-lg border border-border bg-white p-4">
    <Text className="text-base font-semibold text-ink">
      Product photos ({gallery.images.length}/5)
    </Text>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-3"
    >
      {gallery.images.map((image, index) => (
        <View key={image.uri} className="gap-1">
          <Image
            source={{ uri: image.uri }}
            className="h-24 w-32 rounded-lg bg-surface"
          />
          {gallery.images.length > 1 && (
            <Pressable
              disabled={disabled}
              onPress={() => gallery.remove(index)}
              className="absolute right-1 top-1 rounded-full bg-white p-1"
              accessibilityLabel="Remove photo"
            >
              <X size={16} color={themeColors.text} />
            </Pressable>
          )}
          <Pressable
            disabled={disabled || index === 0}
            onPress={() => gallery.cover(index)}
          >
            <Text className="text-xs font-medium text-primary-500">
              {index === 0 ? "Cover photo" : "Make cover"}
            </Text>
          </Pressable>
        </View>
      ))}
      {gallery.images.length < 5 && (
        <Pressable
          disabled={disabled}
          onPress={gallery.open}
          className="h-24 w-24 items-center justify-center rounded-lg border border-border bg-surface"
        >
          <Plus size={24} color={themeColors.muted} />
          <Text className="text-xs text-muted">Add photo</Text>
        </Pressable>
      )}
    </ScrollView>
    <Text className="text-xs text-muted">
      JPEG, PNG or WebP, up to 5 MB each.
    </Text>
    <ImageSourceBottomSheet
      visible={gallery.sourceOpen}
      onClose={gallery.close}
      onSelect={gallery.select}
    />
  </View>
);
