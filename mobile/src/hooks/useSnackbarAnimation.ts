import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";

type SnackbarAnimationOptions = {
  visible: boolean;
  notificationId: number;
  onShown: () => void;
  onDismissed: () => void;
};

export function useSnackbarAnimation({
  visible,
  notificationId,
  onShown,
  onDismissed,
}: SnackbarAnimationOptions) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    let active = true;

    if (visible) {
      opacity.setValue(0);
      scale.setValue(0.9);
    }

    const animation = visible
      ? Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 200,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 200,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      : Animated.timing(opacity, {
          toValue: 0,
          duration: 100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        });

    animation.start(({ finished }) => {
      if (!active || !finished) return;

      if (visible) onShown();
      else onDismissed();
    });

    return () => {
      active = false;
      animation.stop();
    };
  }, [visible, notificationId, opacity, scale, onShown, onDismissed]);

  return { opacity, scale };
}
