import { Text, View } from "react-native";

type AuthHeadingProps = {
  title: string;
  subtitle: string;
  centered?: boolean;
};

export function AuthHeading({
  title,
  subtitle,
  centered = false,
}: AuthHeadingProps) {
  const alignment = centered ? "text-center" : "text-left";

  return (
    <View className="gap-2">
      <Text
        accessibilityRole="header"
        className={`font-bold text-[26px] text-ink ${alignment}`}
      >
        {title}
      </Text>
      <Text
        className={`font-sans text-base leading-6 text-primary-600 ${alignment}`}
      >
        {subtitle}
      </Text>
    </View>
  );
}
