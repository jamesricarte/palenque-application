import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import type { HomeProduct } from "@/src/features/app/consumer-tabs/home/homeTypes";

type PopularProductCardProps = {
  product: HomeProduct;
  onPress: (productId: string) => void;
};

const PopularProductCard = ({ product, onPress }: PopularProductCardProps) => (
  <Pressable
    onPress={() => onPress(product.id)}
    accessibilityRole="button"
    className="w-[48.5%] mb-3 overflow-hidden bg-white border rounded-lg border-white-600"
  >
    {product.image ? (
      <Image
        source={product.image}
        className="w-full aspect-[2/1]"
        resizeMode="cover"
      />
    ) : (
      <View className="items-center justify-center w-full aspect-[2/1] bg-surface">
        <Ionicons name="image-outline" size={28} color={themeColors.muted} />
      </View>
    )}
    <View className="px-2.5 pt-3 pb-4">
      <View className="flex-row items-start justify-between gap-1">
        <Text
          className="flex-1 text-sm font-medium text-brandBlack-500"
          numberOfLines={2}
        >
          {product.name}
        </Text>
        <View className="px-1.5 py-1 rounded-full bg-secondary-500">
          <Text className="text-[6px] font-medium text-white">Available</Text>
        </View>
      </View>
      <View className="flex-row items-center gap-1 mt-1">
        {product.vendorAvatar ? (
          <Image source={product.vendorAvatar} className="w-4 h-4 rounded-sm" />
        ) : (
          <View className="items-center justify-center w-4 h-4 rounded-sm bg-surface">
            <Text className="text-[7px] font-medium text-white-700">
              {product.vendorInitials}
            </Text>
          </View>
        )}
        <Text
          className="flex-1 font-sans text-xs text-white-700"
          numberOfLines={1}
        >
          {product.vendor}
        </Text>
      </View>
      <Text
        className="mt-3 text-base font-semibold text-primary-500"
        adjustsFontSizeToFit
        numberOfLines={1}
      >
        {product.price}
      </Text>
    </View>
  </Pressable>
);

export default PopularProductCard;
