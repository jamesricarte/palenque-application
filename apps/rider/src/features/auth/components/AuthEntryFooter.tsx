import { Link } from "expo-router";
import { Text } from "react-native";
import { themeColors } from "@palenque/design-tokens";

type AuthEntryFooterProps = {
  prompt: string;
  label: string;
  href: "/(auth)/login" | "/(auth)/register";
};

export function AuthEntryFooter({ prompt, label, href }: AuthEntryFooterProps) {
  return (
    <Text className="text-center font-sans text-base text-ink">
      {prompt}{" "}
      <Link href={href} replace asChild>
        <Text className="font-semibold" style={{ color: themeColors.primary }}>
          {label}
        </Text>
      </Link>
    </Text>
  );
}
