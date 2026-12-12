import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";

type OrderingHeaderProps = {
  title: string;
  compact?: boolean;
  onBack?: () => void;
  action?: ReactNode;
};

export const OrderingHeader = ({
  title,
  compact = false,
  onBack,
  action,
}: OrderingHeaderProps) => (
  <View
    className={`flex-row items-center gap-3 border-b border-border bg-white px-4 ${compact ? "h-[72px]" : "pb-5 pt-2"}`}
  >
    {onBack ? (
      <Pressable
        accessibilityLabel="Go back"
        accessibilityRole="button"
        onPress={onBack}
        hitSlop={10}
        className="min-h-11 w-8 items-start justify-center"
      >
        <Ionicons name="arrow-back" size={24} color={themeColors.text} />
      </Pressable>
    ) : null}
    <Text
      accessibilityRole="header"
      className={`flex-1 font-bold text-ink ${compact ? "text-center text-xl" : "text-xl"}`}
    >
      {title}
    </Text>
    {action || compact ? (
      <View className={`items-center justify-center ${compact ? "w-8" : ""}`}>
        {action}
      </View>
    ) : null}
  </View>
);
