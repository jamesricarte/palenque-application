import { ChevronDown, ChevronUp } from "lucide-react-native";
import { Pressable, Text } from "react-native";

import { themeColors } from "@/src/constants/theme";

const OrderProductsToggle = ({
  expanded,
  onToggle,
}: {
  expanded: boolean;
  onToggle: () => void;
}) => {
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      onPress={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      className="mb-4 flex-row items-center justify-center gap-1"
    >
      <Text className="text-sm font-medium text-primary-500">
        {expanded ? "View Less" : "View More"}
      </Text>
      <Chevron size={16} color={themeColors.secondary} />
    </Pressable>
  );
};

export default OrderProductsToggle;
