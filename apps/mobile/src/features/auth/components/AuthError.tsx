import { Text } from "react-native";

export function AuthError({ message }: { message: string }) {
  if (!message) return null;

  return (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="font-sans text-base text-danger"
    >
      {message}
    </Text>
  );
}
