import { Redirect } from "expo-router";
import { Pressable, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthScreenLoading } from "@/src/features/auth/components/AuthScreenLoading";
import useAuth from "@/src/hooks/useAuth";

export default function IndexRoute() {
  const auth = useAuth();
  if (auth.loading) return <AuthScreenLoading />;
  if (!auth.session) return <Redirect href="/login" />;
  if (auth.profileError) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white p-6">
        <Text className="font-sans text-danger">{auth.profileError}</Text>
        <Pressable onPress={auth.refreshProfile}>
          <Text className="p-4 font-semibold text-primary-500">Retry</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <Redirect
      href={
        auth.enrolled && auth.hasRiderRole && !auth.isAdmin
          ? "/(tabs)/dashboard"
          : "/permission-error"
      }
    />
  );
}
