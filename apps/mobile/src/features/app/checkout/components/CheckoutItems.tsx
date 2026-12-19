import { ShoppingBasket } from "lucide-react-native";
import { Image, Text, View } from "react-native";

import { supabase } from "@/src/config/supabaseClient";
import { themeColors } from "@/src/constants/theme";
import { useCheckoutVendorImage } from "@/src/features/app/checkout/useCheckoutVendorImage";
import type { OrderQuote } from "@/src/features/app/ordering/api";
import {
  formatMoney,
  formatPortion,
} from "@/src/features/app/ordering/pricing";

export const CheckoutItems = ({ quote }: { quote: OrderQuote }) => {
  const vendorImage = useCheckoutVendorImage(quote.vendorId);

  return (
    <View className="overflow-hidden rounded-lg border border-border bg-white">
      <View className="flex-row items-center gap-3 border-b border-border px-4 py-4">
        {vendorImage ? (
          <Image
            source={{ uri: vendorImage }}
            className="h-10 w-10 rounded-lg bg-surface"
            resizeMode="cover"
          />
        ) : (
          <View className="h-10 w-10 items-center justify-center rounded-lg bg-surface">
            <Text className="text-base font-semibold text-muted">
              {quote.vendorName.split(" ").map((word) => word[0]).slice(0, 2).join("")}
            </Text>
          </View>
        )}
        <View className="min-w-0 flex-1">
          <Text className="text-base font-semibold text-ink">{quote.vendorName}</Text>
          {quote.marketName ? (
            <Text className="font-sans text-sm leading-6 text-secondary-500">
              {quote.marketName}
            </Text>
          ) : null}
        </View>
        <Text className="font-sans text-sm text-muted">
          {quote.items.length} {quote.items.length === 1 ? "item" : "items"}
        </Text>
      </View>

      {quote.items.map((item, index) => (
        <View
          key={`${item.productId}:${item.portionGrams}`}
          className={`flex-row items-center gap-3 px-4 py-4 ${index ? "border-t border-border" : ""}`}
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
              <ShoppingBasket size={21} color={themeColors.muted} />
            </View>
          )}

          <View className="min-w-0 flex-1 gap-1">
            <Text className="text-base font-semibold text-ink">{item.productName}</Text>
            <Text className="font-sans text-sm leading-6 text-muted">
              {item.portionGrams ? formatPortion(item.portionGrams) : item.unit}
            </Text>
            <Text className="text-base font-semibold text-primary-500">
              {formatMoney(item.subtotal)}
            </Text>
          </View>
          <Text className="font-sans text-sm text-muted underline">
            Qty: {item.quantity}
          </Text>
        </View>
      ))}
    </View>
  );
};
