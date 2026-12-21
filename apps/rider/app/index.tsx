import { Redirect } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import useAuth from "@/src/hooks/useAuth";

export default function IndexRoute() {
  const auth = useAuth();
  if (auth.loading) return <ActivityIndicator />;
  if (auth.profileError)
    return (
      <View className="flex-1 items-center justify-center bg-white p-6">
        <Text className="font-sans text-danger">{auth.profileError}</Text>
        <Pressable onPress={auth.refreshProfile}>
          <Text className="p-4 font-semibold text-primary-500">Retry</Text>
        </Pressable>
      </View>
    );
  return (
    <Redirect
      href={auth.session && auth.enrolled ? "/(tabs)/dashboard" : "/login"}
    />
  );
}
