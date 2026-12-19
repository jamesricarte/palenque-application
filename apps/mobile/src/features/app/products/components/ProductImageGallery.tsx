import { ImageIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Image, Pressable, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { themeColors } from "@/src/constants/theme";

export const ProductImageGallery = ({
  images,
  name,
}: {
  images: string[];
  name: string;
}) => {
  const { width } = useWindowDimensions();
  const [imageWidth, setImageWidth] = useState(width - 32);
  const [page, setPage] = useState(0);
  const position = useSharedValue(0);
  const startPosition = useSharedValue(0);
  const currentPage = useSharedValue(0);

  useEffect(() => {
    position.value = -currentPage.value * imageWidth;
  }, [imageWidth, position, currentPage]);

  const gesture = Gesture.Pan()
    .enabled(images.length > 1)
    .activeOffsetX([-12, 12])
    .failOffsetY([-16, 16])
    .onStart(() => {
      startPosition.value = position.value;
    })
    .onUpdate((event) => {
      const minimum = -(images.length - 1) * imageWidth;
      position.value = Math.max(
        minimum,
        Math.min(0, startPosition.value + event.translationX),
      );
    })
    .onEnd((event) => {
      const direction =
        Math.abs(event.translationX) > imageWidth * 0.2 ||
        Math.abs(event.velocityX) > 500
          ? event.translationX < 0
            ? 1
            : -1
          : 0;
      const nextPage = Math.max(
        0,
        Math.min(images.length - 1, currentPage.value + direction),
      );
      currentPage.value = nextPage;
      position.value = withTiming(-nextPage * imageWidth, { duration: 220 });
      runOnJS(setPage)(nextPage);
    })
    .onFinalize((_event, success) => {
      if (!success) {
        position.value = withTiming(-currentPage.value * imageWidth, {
          duration: 220,
        });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value }],
  }));

  if (!images.length)
    return (
      <View className="h-[250px] w-full items-center justify-center rounded-lg bg-surface">
        <ImageIcon size={36} color={themeColors.muted} />
      </View>
    );

  return (
    <View
      className="overflow-hidden rounded-lg bg-white"
      onLayout={(event) => {
        const measuredWidth = event.nativeEvent.layout.width;
        if (measuredWidth > 0) setImageWidth(measuredWidth);
      }}
    >
      <GestureDetector gesture={gesture}>
        <View className="overflow-hidden" style={{ height: 250 }}>
          <Animated.View className="flex-row" style={animatedStyle}>
            {images.map((uri, index) => (
              <Image
                key={uri}
                accessibilityLabel={`${name} photo ${index + 1}`}
                source={{ uri }}
                resizeMode="cover"
                style={{ width: imageWidth, height: 250 }}
              />
            ))}
          </Animated.View>
        </View>
      </GestureDetector>
      {images.length > 1 && (
        <View className="flex-row justify-center gap-1.5 py-2">
          {images.map((uri, index) => (
            <Pressable
              key={uri}
              accessibilityRole="button"
              accessibilityLabel={`Show photo ${index + 1}`}
              accessibilityState={{ selected: page === index }}
              hitSlop={8}
              onPress={() => {
                currentPage.value = index;
                position.value = withTiming(-index * imageWidth, {
                  duration: 220,
                });
                setPage(index);
              }}
              className={`h-2 w-2 rounded-full ${index === page ? "bg-primary-500" : "bg-border"}`}
            />
          ))}
        </View>
      )}
    </View>
  );
};
