import { Link, Redirect } from "expo-router";
import { ActivityIndicator, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { themeColors } from "@/src/constants/theme";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { useSocialCallback } from "@/src/features/auth/useSocialCallback";

export default function SocialCallbackScreen() {
  const callback = useSocialCallback();

  if (callback.complete) return <Redirect href="/" />;

  return (
    <SafeAreaView className="flex-1 items-center justify-center gap-4 bg-white px-6">
      {callback.error ? (
        <>
          <AuthError message={callback.error} />
          <Link href="/(auth)/login" replace className="p-3">
            <Text className="font-semibold text-primary-600">
              Back to login
            </Text>
          </Link>
        </>
      ) : (
        <ActivityIndicator
          color={themeColors.primary}
          accessibilityLabel="Signing in"
        />
      )}
    </SafeAreaView>
  );
}
