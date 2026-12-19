import { ChevronRight, ImageIcon } from "lucide-react-native";
import { Image, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import type { BasketGroup, BasketItem } from "@/src/features/app/basket/types";
import { QuantityStepper } from "@/src/features/app/ordering/components/QuantityStepper";
import {
  formatMoney,
  formatPortion,
} from "@/src/features/app/ordering/pricing";

type BasketVendorCardProps = {
  group: BasketGroup;
  isUpdating: boolean;
  canCheckout: boolean;
  onCheckout: (vendorId: number) => void;
  onViewVendor: (vendorId: number) => void;
  onViewItem: (productId: number) => void;
  onChangeQuantity: (item: BasketItem, change: number) => void;
  onRemove: (item: BasketItem) => void;
};

export const BasketVendorCard = (props: BasketVendorCardProps) => {
  const group = props.group;
  const vendorId = group.vendorId;

  return (
    <View className="mb-3 overflow-hidden rounded-lg border border-border bg-white">
      <Pressable
        accessibilityLabel={`View ${group.vendorName}`}
        accessibilityRole="link"
        className="min-h-14 flex-row items-center gap-2 border-b border-border px-3 py-2"
        disabled={vendorId === null || !group.vendorAvailable}
        onPress={() => {
          if (vendorId !== null) props.onViewVendor(vendorId);
        }}
      >
        {group.vendorImage ? (
          <Image
            className="h-10 w-10 rounded-md bg-surface"
            source={{ uri: group.vendorImage }}
          />
        ) : (
          <View className="h-10 w-10 items-center justify-center rounded-md bg-surface">
            <Text className="text-sm font-semibold text-muted">
              {group.vendorInitials}
            </Text>
          </View>
        )}
        <View className="min-w-0 flex-1">
          <Text className="text-base font-semibold text-ink">
            {group.vendorName}
          </Text>
          {group.vendorMarket ? (
            <Text className="font-sans text-sm text-secondary-500">
              {group.vendorMarket}
            </Text>
          ) : null}
        </View>
        {vendorId !== null && group.vendorAvailable ? (
          <ChevronRight size={22} color={themeColors.muted} />
        ) : null}
      </Pressable>

      {group.items.map((item) => (
        <View key={item.id} className="mx-3 mt-3 flex-row items-start gap-2">
          <Pressable
            accessibilityLabel={`View ${item.name}`}
            accessibilityRole={item.canView ? "link" : undefined}
            className="h-16 w-16 overflow-hidden rounded-md bg-surface"
            disabled={!item.canView}
            onPress={() => props.onViewItem(item.productId)}
          >
            {item.image ? (
              <Image className="h-full w-full" source={{ uri: item.image }} />
            ) : (
              <View className="h-full w-full items-center justify-center">
                <ImageIcon size={22} color={themeColors.muted} />
              </View>
            )}
          </Pressable>
          <View className="min-w-0 flex-1 gap-1">
            <Text className="text-base font-semibold text-ink">
              {item.name}
            </Text>
            <Text className="font-sans text-sm text-muted">
              {item.portionGrams > 0
                ? formatPortion(item.portionGrams)
                : item.unit}
            </Text>
            <Text className="text-base font-semibold text-primary-500">
              {formatMoney(item.unitPrice)}
            </Text>
            {item.unavailableReason ? (
              <Text className="font-sans text-sm text-danger">
                {item.unavailableReason}
              </Text>
            ) : null}
          </View>
          <View className="items-end">
            <Pressable
              accessibilityLabel={`Remove ${item.name}`}
              accessibilityRole="button"
              className="min-h-8 justify-center"
              disabled={props.isUpdating}
              onPress={() => props.onRemove(item)}
            >
              <Text className="font-medium text-sm text-muted underline">
                Remove
              </Text>
            </Pressable>
            <QuantityStepper
              quantity={item.quantity}
              itemName={item.name}
              onDecrease={() => props.onChangeQuantity(item, -1)}
              onIncrease={() => props.onChangeQuantity(item, 1)}
              decreaseDisabled={item.quantity <= 1 || props.isUpdating}
              increaseDisabled={!item.canIncrease || props.isUpdating}
            />
          </View>
        </View>
      ))}

      {vendorId !== null && group.vendorAvailable ? (
        <Pressable
          accessibilityRole="link"
          className="min-h-10 flex-row items-center justify-between px-3"
          onPress={() => props.onViewVendor(vendorId)}
        >
          <Text className="text-sm font-semibold text-primary-500">
            + Add more items
          </Text>
          <ChevronRight size={18} color={themeColors.primary} />
        </Pressable>
      ) : null}

      <View className="flex-row items-center justify-between border-t border-border px-3 pt-3">
        <Text className="font-sans text-sm text-muted">Subtotal</Text>
        <Text className="text-lg font-bold text-ink">
          {formatMoney(group.subtotal)}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{
          disabled:
            !props.canCheckout ||
            !group.vendorAvailable ||
            group.items.some((item) => Boolean(item.unavailableReason)),
        }}
        className={`mx-3 mb-3 mt-2 min-h-10 items-center justify-center rounded-md bg-primary-500 px-4 ${!props.canCheckout || !group.vendorAvailable || group.items.some((item) => Boolean(item.unavailableReason)) ? "opacity-60" : ""}`}
        disabled={
          !props.canCheckout ||
          !group.vendorAvailable ||
          group.items.some((item) => Boolean(item.unavailableReason))
        }
        onPress={() => {
          if (vendorId !== null) props.onCheckout(vendorId);
        }}
      >
        <Text className="text-base font-semibold text-white">Checkout</Text>
      </Pressable>
    </View>
  );
};
