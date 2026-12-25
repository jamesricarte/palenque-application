import { Redirect } from "expo-router";
import { ShieldAlert } from "lucide-react-native";
import { Pressable, ScrollView, Text, View } from "react-native";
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
  if (!auth.session || auth.profileError || auth.enrolled)
    return <Redirect href="/" />;

  const canRegister = !auth.isAdmin && !auth.hasRiderRole;
  const message = auth.isAdmin
    ? "Administrator accounts can’t access Palenque Rider. Log in with a rider account to continue."
    : canRegister
      ? "Register this account as a rider to access the rider dashboard, or log in with a different account."
      : "Your account currently can’t access the rider dashboard.";

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView contentContainerClassName="grow items-center justify-center px-6 py-8">
        <View className="w-full max-w-md items-center">
          <View className="size-20 items-center justify-center rounded-full bg-primary-50">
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
          <Text className="mt-2 text-center font-sans text-base leading-6 text-muted">
            {message}
          </Text>
          <View className="mt-6 w-full gap-2">
            <AuthError message={permission.error} />
            {canRegister ? (
              <>
                <AuthAction
                  label="Register as a rider"
                  onPress={permission.register}
                  disabled={permission.loading}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ busy: permission.loading }}
                  onPress={permission.switchAccount}
                  disabled={permission.loading}
                  className="min-h-14 items-center justify-center px-4 disabled:opacity-60"
                >
                  <Text className="text-center font-semibold text-base text-muted">
                    {permission.loading
                      ? "Signing out…"
                      : "Log in with a different account"}
                  </Text>
                </Pressable>
              </>
            ) : (
              <AuthAction
                label="Log in with a different account"
                onPress={permission.switchAccount}
                loading={permission.loading}
              />
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
