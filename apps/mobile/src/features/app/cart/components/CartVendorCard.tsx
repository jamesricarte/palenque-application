import { Circle, CircleDot, ImageIcon } from "lucide-react-native";
import { Image, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import type { CartGroup, CartItem } from "@/src/features/app/cart/types";
import { QuantityStepper } from "@/src/features/app/ordering/components/QuantityStepper";
import {
  formatMoney,
  formatPortion,
} from "@/src/features/app/ordering/pricing";

type CartVendorCardProps = {
  group: CartGroup;
  selected: boolean;
  isUpdating: boolean;
  onSelect: (vendorId: number) => void;
  onOpen?: (vendorId: number) => void;
  onViewVendor: (vendorId: number) => void;
  onViewItem: (productId: number) => void;
  onChangeQuantity: (item: CartItem, change: number) => void;
  onRemove: (item: CartItem) => void;
};

export const CartVendorCard = (props: CartVendorCardProps) => {
  const group = props.group;
  const vendorId = group.vendorId;

  return (
    <View
      className={`mb-4 overflow-hidden rounded-lg border ${props.selected ? "border-primary-500" : "border-border"} bg-white`}
    >
      <View className="flex-row items-center gap-2 border-b border-border bg-white px-4">
        <Pressable
          accessibilityLabel={
            props.onOpen ? `Open ${group.vendorName} cart` : group.vendorName
          }
          accessibilityRole={props.onOpen ? "button" : undefined}
          className="min-h-14 flex-1 flex-row items-center gap-2 py-2"
          disabled={vendorId === null || !group.vendorAvailable}
          onPress={() => {
            if (vendorId !== null) props.onOpen?.(vendorId);
          }}
        >
          {group.vendorImage ? (
            <Image
              className="h-10 w-10 rounded-full bg-white"
              source={{ uri: group.vendorImage }}
            />
          ) : (
            <View className="h-10 w-10 items-center justify-center rounded-full bg-secondary-100">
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
              <Text className="font-sans text-sm text-muted">
                {group.vendorMarket}
              </Text>
            ) : null}
          </View>
        </Pressable>

        {vendorId !== null && group.vendorAvailable ? (
          <Pressable
            accessibilityLabel={`Select ${group.vendorName} for checkout`}
            accessibilityRole="radio"
            aria-checked={props.selected}
            accessibilityState={{ checked: props.selected }}
            className="min-h-11 min-w-8 items-center justify-center"
            disabled={props.isUpdating}
            onPress={() => props.onSelect(vendorId)}
          >
            {props.selected ? (
              <CircleDot
                size={18}
                color={props.selected ? themeColors.primary : themeColors.muted}
              />
            ) : (
              <Circle
                size={18}
                color={props.selected ? themeColors.primary : themeColors.muted}
              />
            )}
          </Pressable>
        ) : null}

        {vendorId !== null && group.vendorAvailable ? (
          <Pressable
            accessibilityLabel={`View ${group.vendorName}`}
            accessibilityRole="link"
            className="min-h-11 justify-center pl-2"
            onPress={() => props.onViewVendor(vendorId)}
          >
            <Text className="text-sm font-semibold text-muted">View</Text>
          </Pressable>
        ) : null}
      </View>

      {group.items.map((item, itemIndex) => (
        <View
          key={item.id}
          className={`gap-3 p-4 ${itemIndex > 0 ? "border-t border-border" : ""}`}
        >
          <View className="flex-row items-start gap-2">
            <Pressable
              accessibilityLabel={
                item.canView ? `View ${item.name}` : item.name
              }
              accessibilityRole={item.canView ? "link" : undefined}
              className="min-w-0 flex-1 flex-row items-start gap-3"
              disabled={!item.canView}
              onPress={() => props.onViewItem(item.productId)}
            >
              {item.image ? (
                <Image
                  className="h-[70px] w-[70px] rounded-lg bg-surface"
                  source={{ uri: item.image }}
                />
              ) : (
                <View className="h-[70px] w-[70px] items-center justify-center rounded-lg bg-surface">
                  <ImageIcon size={22} color={themeColors.muted} />
                </View>
              )}
              <View className="min-w-0 flex-1">
                <Text className="text-xl font-semibold text-ink">
                  {item.name}
                </Text>
                <Text className="font-sans text-sm leading-5 text-muted">
                  {item.portionGrams > 0
                    ? `${formatPortion(item.portionGrams)} portion`
                    : item.unit}
                </Text>
                <Text className="font-sans text-sm leading-5 text-muted">
                  <Text className="text-lg font-semibold text-primary-500">
                    {formatMoney(item.unitPrice)}
                  </Text>
                  {item.portionGrams > 0 && item.basePrice > 0
                    ? `  ·  ${formatMoney(item.basePrice)}/${item.priceUnit}`
                    : ""}
                </Text>
              </View>
            </Pressable>
            <Pressable
              accessibilityLabel={`Remove ${item.name}`}
              accessibilityRole="button"
              className="min-h-11 justify-center"
              disabled={props.isUpdating}
              onPress={() => props.onRemove(item)}
            >
              <Text className="font-medium text-sm text-muted">Remove</Text>
            </Pressable>
          </View>

          {item.unavailableReason ? (
            <Text className="font-sans text-sm text-danger">
              {item.unavailableReason}
            </Text>
          ) : null}

          <View className="flex-row items-center justify-between gap-3 border-t border-surface pt-2">
            <Text className="font-medium text-base text-ink">
              {item.portionGrams > 0 ? "Portions" : "Quantity"}
            </Text>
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
    </View>
  );
};
