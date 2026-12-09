import { Ionicons } from "@expo/vector-icons";
import { Link, Redirect } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { themeColors } from "@/src/constants/theme";
import { AuthEntryLayout } from "@/src/features/auth/components/AuthEntryLayout";
import { AuthHeading } from "@/src/features/auth/components/AuthHeading";
import { useSocialCallback } from "@/src/features/auth/useSocialCallback";

export default function SocialCallbackScreen() {
  const callback = useSocialCallback();

  if (callback.complete) return <Redirect href="/" />;

  return (
    <AuthEntryLayout
      footer={
        callback.error ? (
          <View className="w-full gap-4">
            <Text className="text-center font-sans text-base leading-6 text-muted">
              You can choose another way to log in.
            </Text>
            <Link href="/(auth)/login" replace asChild>
              <Pressable
                accessibilityRole="button"
                className="min-h-14 items-center justify-center rounded-lg bg-primary-500 px-4 py-4 active:bg-primary-600"
              >
                <Text className="text-center font-semibold text-base text-white">
                  Back to login
                </Text>
              </Pressable>
            </Link>
          </View>
        ) : (
          <Text className="font-sans text-base text-muted">
            Please keep this screen open.
          </Text>
        )
      }
    >
      <View className="gap-6">
        <View
          accessible={false}
          className="size-[72px] items-center justify-center rounded-full bg-primary-50"
        >
          {callback.error ? (
            <Ionicons
              name="log-in-outline"
              size={36}
              color={themeColors.primary}
            />
          ) : (
            <ActivityIndicator
              color={themeColors.primary}
              accessibilityLabel="Signing in"
            />
          )}
        </View>

        <AuthHeading
          title={callback.error ? "Couldn't sign you in" : "Signing you in"}
          subtitle={
            callback.error
              ? "Let's start sign-in again."
              : "Getting your Palenque account ready."
          }
        />

        {callback.error ? (
          <View className="flex-row items-start gap-3 rounded-lg border border-border bg-surface p-4">
            <Ionicons
              accessible={false}
              name="alert-circle-outline"
              size={22}
              color={themeColors.danger}
            />
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              className="flex-1 font-sans text-base leading-6 text-ink"
            >
              {callback.error}
            </Text>
          </View>
        ) : (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            className="font-sans text-base leading-6 text-muted"
          >
            This will only take a moment.
          </Text>
        )}
      </View>
    </AuthEntryLayout>
  );
}
