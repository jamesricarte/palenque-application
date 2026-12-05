import { Image, Text, View } from "react-native";
import iconGoogle from "@/src/assets/iconGoogle.png";
import iconFacebook from "@/src/assets/iconFacebook.png";

const socialProviders = [
  { name: "Google", icon: iconGoogle },
  { name: "Facebook", icon: iconFacebook },
];

export function SocialAuthOptions({ prompt }: { prompt: string }) {
  return (
    <View className="mt-6 gap-4">
      <Text className="text-center font-sans text-base text-muted">
        {prompt}
      </Text>

      {socialProviders.map((provider) => (
        <View
          key={provider.name}
          accessible
          accessibilityRole="button"
          accessibilityState={{ disabled: true }}
          accessibilityLabel={`Continue with ${provider.name}, unavailable`}
          className="min-h-14 flex-row items-center justify-center rounded-lg border border-border px-12 py-4 opacity-60"
        >
          <Image
            accessible={false}
            source={provider.icon}
            className="absolute left-4 size-5"
            resizeMode="contain"
          />
          <Text className="text-center font-semibold text-base text-ink">
            Continue with {provider.name}
          </Text>
        </View>
      ))}
    </View>
  );
}
