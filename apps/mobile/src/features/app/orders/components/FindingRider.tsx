import { useEffect, useRef } from "react";
import { Animated, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";

const FindingRider = () => {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0.3))).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence(dots.map((dot) =>
        Animated.sequence([
          Animated.timing(dot, { toValue: 1, duration: 180, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0.3, duration: 180, useNativeDriver: true }),
        ])
      )),
    );

    animation.start();

    return () => animation.stop();
  }, [dots]);

  return (
    <View className="flex-row items-center gap-2 rounded-lg bg-secondary-50 px-3 py-3">
      <Text className="font-sans text-sm text-secondary-600">Finding delivery rider</Text>
      <View className="flex-row gap-1">
        {dots.map((dot, index) => (
          <Animated.View key={index} style={{ opacity: dot, backgroundColor: themeColors.secondary }} className="h-1.5 w-1.5 rounded-full" />
        ))}
      </View>
    </View>
  );
};

export default FindingRider;
