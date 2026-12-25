import { ActivityIndicator, Pressable, Text } from "react-native";
import { themeColors } from "@palenque/design-tokens";

type AuthActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  mutedWhenDisabled?: boolean;
};

export function AuthAction({
  label,
  onPress,
  disabled = false,
  loading = false,
  mutedWhenDisabled = false,
}: AuthActionProps) {
  const unavailable = disabled || loading;
  const isMuted = mutedWhenDisabled && disabled && !loading;
  const background = isMuted
    ? "bg-surface"
    : "bg-primary-500 active:bg-primary-600";
  const opacity = disabled && !loading && !isMuted ? "opacity-60" : "";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: unavailable }}
      onPress={onPress}
      disabled={unavailable}
      className={`min-h-14 items-center justify-center rounded-lg px-4 py-4 ${background} ${opacity}`}
    >
      {loading ? (
        <ActivityIndicator color={themeColors.white} size="small" />
      ) : (
        <Text
          className={`text-center font-semibold text-base ${isMuted ? "text-muted" : "text-white"}`}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
