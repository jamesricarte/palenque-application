import { Ionicons } from "@expo/vector-icons";
import { ImageIcon } from "lucide-react-native";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import type { HomeProduct } from "@/src/features/app/consumer-tabs/home/homeTypes";

type PopularProductCardProps = {
  product: HomeProduct;
  onPress: (productId: string) => void;
  onAdd: (productId: string) => void;
  isAdding: boolean;
};

const PopularProductCard = ({
  product,
  onPress,
  onAdd,
  isAdding,
}: PopularProductCardProps) => (
  <View className="mx-4 mb-3 flex-row items-start gap-3 bg-white">
    <Pressable
      onPress={() => onPress(product.id)}
      accessibilityRole="button"
      accessibilityLabel={`View ${product.name}`}
      className="min-w-0 flex-1 flex-row gap-3 py-1"
    >
      <View className="h-20 w-20 overflow-hidden rounded-lg bg-surface">
        {product.image ? (
          <Image
            source={product.image}
            className="h-full w-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-full w-full items-center justify-center">
            <ImageIcon size={28} color={themeColors.muted} />
          </View>
        )}
      </View>
      <View className="min-w-0 flex-1">
        <Text
          className="text-sm font-medium text-brandBlack-500"
          numberOfLines={2}
        >
          {product.name}
        </Text>
        <Text
          className="mt-0.5 text-base font-semibold text-primary-500"
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {product.price}
        </Text>
        <Text
          className="mt-0.5 font-sans text-xs text-white-700"
          numberOfLines={1}
        >
          {product.category ?? "Fresh produce"}
        </Text>
        <View className="mt-1.5 flex-row items-center gap-1">
          {product.vendorAvatar ? (
            <Image
              source={product.vendorAvatar}
              className="h-4 w-4 rounded-sm"
            />
          ) : (
            <View className="h-4 w-4 items-center justify-center rounded-sm bg-surface">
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
      </View>
    </Pressable>
    <View className="items-end justify-between self-stretch py-1">
      <View className="rounded-full bg-secondary-500 px-2 py-1">
        <Text className="text-[8px] font-medium text-white">Available</Text>
      </View>
      <Pressable
        onPress={() => onAdd(product.id)}
        accessibilityRole="button"
        accessibilityLabel={`Add ${product.name} to basket`}
        accessibilityState={{ disabled: isAdding, busy: isAdding }}
        disabled={isAdding}
        className="h-11 w-11 items-end justify-center"
      >
        <View className="h-7 w-7 items-center justify-center rounded-md bg-primary-500">
          {isAdding ? (
            <ActivityIndicator size="small" color={themeColors.white} />
          ) : (
            <Ionicons name="bag-add-outline" size={20} color={themeColors.white} />
          )}
        </View>
      </Pressable>
    </View>
  </View>
);

export default PopularProductCard;
