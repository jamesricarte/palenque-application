import { ChevronRight, MapPin, Store } from "lucide-react-native";
import { Image, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import type { HomeMarket } from "@/src/features/app/consumer-tabs/home/homeTypes";
import { formatDistance } from "@/src/features/app/consumer-tabs/home/locationUtils";

type Props = { market: HomeMarket; onPress: (marketId: string) => void };

const PublicMarketListCard = ({ market, onPress }: Props) => (
  <Pressable
    onPress={() => onPress(market.id)}
    accessibilityRole="button"
    accessibilityLabel={`View ${market.name}`}
    className="mb-4 overflow-hidden rounded-lg border border-white-600 bg-white"
  >
    <View className="h-36 bg-surface">
      {market.image ? (
        <Image
          source={market.image}
          resizeMode="cover"
          className="h-full w-full"
        />
      ) : (
        <View className="flex-1 items-center justify-center">
          <Store size={36} color={themeColors.muted} />
        </View>
      )}
    </View>
    <View className="p-3">
      <View className="flex-row items-center gap-2">
        <Text className="flex-1 text-base font-semibold text-brandBlack-500">
          {market.name}
        </Text>
        <ChevronRight size={20} color={themeColors.muted} />
      </View>
      <View className="mt-1 flex-row items-start gap-1.5">
        <MapPin size={14} color={themeColors.muted} />
        <Text className="flex-1 font-sans text-xs text-white-700">
          {market.address}
        </Text>
      </View>
      <View className="mt-3 flex-row items-center justify-between gap-3">
        <View className="flex-1 flex-row items-center gap-1.5">
          <Store size={14} color={themeColors.secondary} />
          <Text className="flex-1 text-xs font-medium text-secondary-500">
            {market.vendorCount} partnered{" "}
            {market.vendorCount === 1 ? "vendor" : "vendors"}
          </Text>
        </View>
        {market.distanceInKm !== null && (
          <Text className="font-sans text-xs text-white-700">
            {formatDistance(market.distanceInKm)} away
          </Text>
        )}
      </View>
    </View>
  </Pressable>
);

export default PublicMarketListCard;
