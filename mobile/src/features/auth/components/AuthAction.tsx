import { ActivityIndicator, Pressable, Text } from "react-native";
import { themeColors } from "@/src/constants/theme";

type AuthActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

export function AuthAction({
  label,
  onPress,
  disabled = false,
  loading = false,
}: AuthActionProps) {
  const unavailable = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: unavailable }}
      onPress={onPress}
      disabled={unavailable}
      className={`min-h-14 items-center justify-center rounded-lg bg-primary-500 px-4 py-4 active:bg-primary-600 ${disabled && !loading ? "opacity-60" : ""}`}
    >
      {loading ? (
        <ActivityIndicator color={themeColors.white} size="small" />
      ) : (
        <Text className="text-center font-semibold text-base text-white">
          {label}
        </Text>
      )}
    </Pressable>
  );
}
