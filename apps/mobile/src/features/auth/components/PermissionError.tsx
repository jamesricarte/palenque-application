import { ShieldAlert } from "lucide-react-native";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { themeColors } from "@/src/constants/theme";
import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthError } from "@/src/features/auth/components/AuthError";

type PermissionAction = {
  label: string;
  onPress: () => void;
  loading?: boolean;
};

type PermissionErrorProps = {
  description: string;
  primary: PermissionAction;
  secondary?: PermissionAction;
  error?: string;
};

export function PermissionError({
  description,
  primary,
  secondary,
  error,
}: PermissionErrorProps) {
  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView contentContainerClassName="grow items-center justify-center px-6 py-8">
        <View className="w-full max-w-md items-center">
          <View
            accessible={false}
            className="size-20 items-center justify-center rounded-full bg-primary-50"
          >
            <ShieldAlert size={40} color={themeColors.primary} />
          </View>
          <Text
            accessibilityRole="header"
            className="mt-5 text-center text-[26px] font-bold text-ink"
          >
            Access unavailable
          </Text>
          <Text className="mt-2 text-center font-sans text-base leading-6 text-muted">
            {description}
          </Text>
          <View className="mt-6 w-full gap-2">
            <AuthError message={error ?? ""} />
            <AuthAction
              label={primary.label}
              onPress={primary.onPress}
              loading={primary.loading}
              disabled={secondary?.loading}
            />
            {secondary ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ busy: secondary.loading }}
                className="min-h-14 items-center justify-center px-4 disabled:opacity-60"
                onPress={secondary.onPress}
                disabled={primary.loading || secondary.loading}
              >
                <Text className="text-center text-base font-semibold text-muted">
                  {secondary.loading ? "Signing out…" : secondary.label}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
