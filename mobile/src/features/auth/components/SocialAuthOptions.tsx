import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
import iconGoogle from "@/src/assets/iconGoogle.png";
import iconFacebook from "@/src/assets/iconFacebook.png";
import { themeColors } from "@/src/constants/theme";

const socialProviders = [
  { id: "google", name: "Google", icon: iconGoogle },
  { id: "facebook", name: "Facebook", icon: iconFacebook },
] as const;

type SocialProvider = (typeof socialProviders)[number]["id"];

type SocialAuthOptionsProps = {
  prompt: string;
  disabled: boolean;
  loading: SocialProvider | null;
  onContinue: (provider: SocialProvider) => void;
};

export function SocialAuthOptions({
  prompt,
  disabled,
  loading,
  onContinue,
}: SocialAuthOptionsProps) {
  const unavailable = disabled || loading !== null;

  return (
    <View className="mt-6 gap-4">
      <Text className="text-center font-sans text-base text-muted">
        {prompt}
      </Text>

      {socialProviders.map((provider) => {
        const busy = provider.id === loading;
        const label = `Continue with ${provider.name}`;

        return (
          <Pressable
            key={provider.id}
            accessibilityRole="button"
            accessibilityState={{ disabled: unavailable, busy }}
            accessibilityLabel={label}
            disabled={unavailable}
            onPress={() => onContinue(provider.id)}
            className={`min-h-14 flex-row items-center justify-center rounded-lg border border-border px-12 py-4 active:bg-surface ${unavailable && !busy ? "opacity-60" : ""}`}
          >
            <View className="absolute left-4 size-5 items-center justify-center">
              {busy ? (
                <ActivityIndicator color={themeColors.primary} size="small" />
              ) : (
                <Image
                  accessible={false}
                  source={provider.icon}
                  className="size-5"
                  resizeMode="contain"
                />
              )}
            </View>
            <Text className="text-center font-semibold text-base text-ink">
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
