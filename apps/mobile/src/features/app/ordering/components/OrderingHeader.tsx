import { ArrowLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";

type OrderingHeaderProps = {
  title: string;
  compact?: boolean;
  large?: boolean;
  onBack?: () => void;
  action?: ReactNode;
};

export const OrderingHeader = ({
  title,
  compact = false,
  large = false,
  onBack,
  action,
}: OrderingHeaderProps) => (
  <View
    className={`flex-row items-center gap-3 border-b border-border bg-white px-4 ${compact ? (large ? "h-[72px]" : "h-14") : "pb-5 pt-2"}`}
  >
    {onBack ? (
      <Pressable
        accessibilityLabel="Go back"
        accessibilityRole="button"
        onPress={onBack}
        hitSlop={10}
        className="min-h-11 w-8 items-start justify-center"
      >
        <ArrowLeft size={24} color={compact ? themeColors.muted : themeColors.text} />
      </Pressable>
    ) : null}
    <Text
      accessibilityRole="header"
      className={`flex-1 font-bold text-ink ${compact ? (large ? "text-center text-xl" : "text-center text-base") : "text-xl"}`}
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
