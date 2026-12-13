import { Text, View } from "react-native";

type VendorOrderBadgeProps = {
  count: number;
};

export const VendorOrderBadge = ({ count }: VendorOrderBadgeProps) =>
  count > 0 ? (
    <View className="absolute right-0 items-center justify-center min-w-4 h-4 px-1 rounded-full top-1 bg-danger">
      <Text className="text-[10px] font-medium text-white">
        {count > 99 ? "99+" : count}
      </Text>
    </View>
  ) : null;
