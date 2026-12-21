import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

const skeletonCards = ["first", "second"];

const DeliveryListSkeleton = () => {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.5, { duration: 900 }), -1, true);

    return () => cancelAnimation(opacity);
  }, [opacity]);

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View
      accessibilityLabel="Loading deliveries"
      accessibilityRole="progressbar"
      className="gap-4"
    >
      {skeletonCards.map((card) => (
        <View key={card} className="gap-4 rounded-lg border border-white-600 bg-white p-4">
          <Animated.View style={pulse} className="gap-4">
            <View className="flex-row items-start justify-between gap-3">
              <View className="h-5 w-1/2 rounded-full bg-border" />
              <View className="h-7 w-20 rounded-full bg-border" />
            </View>
            <View className="flex-row items-center gap-3">
              <View className="h-8 w-8 rounded-full bg-border" />
              <View className="h-3 w-28 rounded-full bg-border" />
            </View>
            <View className="flex-row items-center gap-3">
              <View className="h-[52px] w-[52px] rounded-lg bg-border" />
              <View className="flex-1 gap-2">
                <View className="h-4 w-3/4 rounded-full bg-border" />
                <View className="h-3 w-1/2 rounded-full bg-border" />
                <View className="h-3 w-1/3 rounded-full bg-border" />
              </View>
              <View className="h-3 w-10 rounded-full bg-border" />
            </View>
            <View className="flex-row items-center justify-between">
              <View className="h-4 w-24 rounded-full bg-border" />
              <View className="h-4 w-16 rounded-full bg-border" />
            </View>
            <View className="gap-2">
              <View className="h-3 w-1/2 rounded-full bg-border" />
              <View className="flex-row items-center gap-2">
                <View className="h-4 w-4 rounded-full bg-border" />
                <View className="h-3 w-3/4 rounded-full bg-border" />
              </View>
            </View>
          </Animated.View>
        </View>
      ))}
    </View>
  );
};

export default DeliveryListSkeleton;
