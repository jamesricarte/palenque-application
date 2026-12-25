import { Animated, Platform, Text, View } from "react-native";
import { themeColors } from "@palenque/design-tokens";
import { useSnackbarAnimation } from "@/src/hooks/useSnackbarAnimation";

type SnackbarProps = {
  message: string;
  bottom: number;
  visible: boolean;
  notificationId: number;
  onShown: () => void;
  onDismissed: () => void;
};

export function Snackbar(props: SnackbarProps) {
  const animation = useSnackbarAnimation(props);

  return (
    <View
      pointerEvents="none"
      className="absolute left-2 right-2"
      style={{ bottom: props.bottom }}
    >
      <Animated.View
        className="min-h-12 justify-center rounded bg-snackbar-surface px-4 py-3.5"
        style={{
          opacity: animation.opacity,
          transform: [{ scale: animation.scale }],
          elevation: 2,
          shadowColor: themeColors.text,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.15,
          shadowRadius: 2,
        }}
      >
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          className="text-sm leading-5 text-snackbar-text"
          style={{
            fontFamily: Platform.select({
              ios: "System",
              android: "sans-serif",
              default: "system-ui",
            }),
          }}
        >
          {props.message}
        </Text>
      </Animated.View>
    </View>
  );
}
