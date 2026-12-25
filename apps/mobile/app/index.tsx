import { Redirect } from "expo-router";
import { ActivityIndicator, Pressable, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { themeColors } from "@/src/constants/theme";
import { useAuthEntry } from "@/src/features/auth/useAuthEntry";
import { ConsumerPermission } from "@/src/features/auth/components/ConsumerPermission";

export default function Index() {
  const entry = useAuthEntry();

  if (entry.loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color={themeColors.primary} />
      </SafeAreaView>
    );
  }

  if (entry.profileError) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-4 bg-white px-4">
        <Text
          className="text-center font-sans text-base text-ink"
          accessibilityRole="alert"
        >
          {entry.profileError}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={entry.retry}
          className="rounded-lg bg-primary-500 px-5 py-3"
        >
          <Text className="font-semibold text-white">Try again</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void entry.logout()}
          className="p-3"
        >
          <Text className="font-semibold text-ink">Sign out</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (entry.permissionDenied) return <ConsumerPermission />;

  return <Redirect href={entry.destination} />;
}
