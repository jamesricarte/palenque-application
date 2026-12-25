import { Redirect } from "expo-router";
import { ShieldAlert } from "lucide-react-native";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { themeColors } from "@palenque/design-tokens";

import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { AuthScreenLoading } from "@/src/features/auth/components/AuthScreenLoading";
import usePermissionError from "@/src/features/auth/usePermissionError";
import useAuth from "@/src/hooks/useAuth";

export default function PermissionErrorScreen() {
  const auth = useAuth();
  const permission = usePermissionError();

  if (auth.loading || permission.checkingAccess) return <AuthScreenLoading />;
  if (
    !auth.session ||
    auth.profileError ||
    (auth.enrolled && auth.hasRiderRole && !auth.isAdmin)
  )
    return <Redirect href="/" />;

  const isNonRider = !auth.isAdmin && !auth.hasRiderRole;
  const message = auth.isAdmin
    ? "Administrator accounts can’t access Palenque Rider. Log in with a rider account to continue."
    : isNonRider
      ? "This account doesn't have rider access. Log in with a different account."
      : "Your account currently can’t access the rider dashboard.";

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView contentContainerClassName="grow items-center justify-center px-6 py-8">
        <View className="items-center w-full max-w-md">
          <View className="items-center justify-center rounded-full size-20 bg-primary-50">
            <ShieldAlert
              accessible={false}
              size={40}
              color={themeColors.primary}
            />
          </View>
          <Text
            accessibilityRole="header"
            className="mt-5 text-center font-bold text-[26px] text-ink"
          >
            Access unavailable
          </Text>
          <Text className="mt-2 font-sans text-base leading-6 text-center text-muted">
            {message}
          </Text>
          <View className="w-full gap-2 mt-6">
            <AuthError message={permission.error} />
            <AuthAction
              label="Log in with a different account"
              onPress={permission.switchAccount}
              loading={permission.loading}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
