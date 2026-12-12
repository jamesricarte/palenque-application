import { Ionicons } from "@expo/vector-icons";
import { Image, Text, View } from "react-native";

import { supabase } from "@/src/config/supabaseClient";
import { themeColors } from "@/src/constants/theme";
import type { OrderQuote } from "@/src/features/app/ordering/api";
import {
  formatMoney,
  formatPortion,
} from "@/src/features/app/ordering/pricing";

export const CheckoutItems = ({ quote }: { quote: OrderQuote }) => (
  <View className="overflow-hidden rounded-lg border border-white-600 bg-white">
    <View className="flex-row items-center gap-3 border-b border-white-600 bg-surface px-4 py-4">
      <View className="h-10 w-10 items-center justify-center rounded-lg bg-secondary-500/10">
        <Ionicons
          name="storefront-outline"
          size={19}
          color={themeColors.secondary}
        />
      </View>
      <View className="flex-1">
        <Text className="text-base font-semibold text-brandBlack-500">
          {quote.vendorName}
        </Text>
        {quote.marketName ? (
          <Text className="font-sans text-sm text-white-700">
            {quote.marketName}
          </Text>
        ) : null}
      </View>
    </View>

    {quote.items.map((item, index) => (
      <View
        key={`${item.productId}:${item.portionGrams}`}
        className={`flex-row items-center gap-3 px-4 py-4 ${index ? "border-t border-white-600" : ""}`}
      >
        {item.imagePath ? (
          <Image
            source={{
              uri: supabase.storage
                .from("products")
                .getPublicUrl(item.imagePath).data.publicUrl,
            }}
            className="h-[60px] w-[60px] rounded-lg bg-surface"
            resizeMode="cover"
          />
        ) : (
          <View className="h-[60px] w-[60px] items-center justify-center rounded-lg bg-surface">
            <Ionicons
              name="basket-outline"
              size={21}
              color={themeColors.muted}
            />
          </View>
        )}

        <View className="flex-1 gap-1">
          <Text className="text-base font-semibold text-brandBlack-500">
            {item.productName}
          </Text>
          <Text className="font-sans text-sm leading-6 text-white-700">
            {item.quantity} ×{" "}
            {item.portionGrams ? formatPortion(item.portionGrams) : item.unit}
          </Text>
        </View>
        <Text className="text-base font-semibold text-primary-500">
          {formatMoney(item.subtotal)}
        </Text>
      </View>
    ))}
  </View>
);
