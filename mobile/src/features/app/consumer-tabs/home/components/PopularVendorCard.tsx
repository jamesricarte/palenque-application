import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import type { HomeVendor } from "@/src/features/app/consumer-tabs/home/homeTypes";

type PopularVendorCardProps = {
  vendor: HomeVendor;
  onPress: (vendorId: string) => void;
};

const PopularVendorCard = ({ vendor, onPress }: PopularVendorCardProps) => (
  <Pressable
    onPress={() => onPress(vendor.id)}
    accessibilityRole="button"
    className="flex-row items-center w-[228px] gap-2 p-1.5 border rounded-lg border-white-600 bg-white"
  >
    {vendor.image ? (
      <Image
        source={vendor.image}
        className="w-[60px] h-[60px] rounded"
        resizeMode="cover"
      />
    ) : (
      <View className="items-center justify-center w-[60px] h-[60px] rounded bg-primary-50">
        <Text className="font-semibold text-primary-500">
          {vendor.initials}
        </Text>
      </View>
    )}
    <View className="flex-1">
      <Text
        className="text-sm font-medium text-brandBlack-500"
        numberOfLines={1}
      >
        {vendor.name}
      </Text>
      <Text className="font-sans text-xs text-white-700" numberOfLines={1}>
        {vendor.category}
      </Text>
      {vendor.marketName && (
        <View className="flex-row items-start gap-1 mt-2">
          <Ionicons
            name="location-outline"
            size={14}
            color={themeColors.secondary}
          />
          <Text
            className="flex-1 text-xs font-medium text-secondary-500"
            numberOfLines={2}
          >
            {vendor.marketName}
          </Text>
        </View>
      )}
    </View>
  </Pressable>
);

export default PopularVendorCard;
