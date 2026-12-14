import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import type { HomeMarket } from "@/src/features/app/consumer-tabs/home/homeTypes";

type NearbyMarketCardProps = {
  market: HomeMarket;
  onPress: (marketId: string) => void;
};

const NearbyMarketCard = ({ market, onPress }: NearbyMarketCardProps) => (
  <Pressable
    onPress={() => onPress(market.id)}
    accessibilityRole="button"
    className="w-64 overflow-hidden bg-white border rounded-lg border-white-600"
  >
    {market.image ? (
      <Image source={market.image} className="w-full h-24" resizeMode="cover" />
    ) : (
      <View className="items-center justify-center h-24 bg-surface">
        <Ionicons
          name="storefront-outline"
          size={30}
          color={themeColors.muted}
        />
      </View>
    )}
    <View className="p-3">
      <Text
        className="text-sm font-medium text-brandBlack-500"
        numberOfLines={1}
      >
        {market.name}
      </Text>
      <View className="flex-row items-start gap-1.5 mt-1">
        <Ionicons name="location-outline" size={14} color={themeColors.muted} />
        <Text
          className="flex-1 font-sans text-xs text-white-700"
          numberOfLines={2}
        >
          {market.address}
        </Text>
      </View>
      <View className="flex-row items-center gap-1.5 mt-3">
        <Ionicons
          name="storefront-outline"
          size={14}
          color={themeColors.secondary}
        />
        <Text className="flex-1 text-xs font-medium text-secondary-500">
          {market.vendorCount} partnered{" "}
          {market.vendorCount === 1 ? "vendor" : "vendors"}
        </Text>
      </View>
    </View>
  </Pressable>
);

export default NearbyMarketCard;
