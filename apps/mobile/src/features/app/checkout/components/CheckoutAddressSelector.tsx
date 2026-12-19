import { MapPin, Phone, Plus } from "lucide-react-native";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import {
  formatAddress,
  type CheckoutAddress,
} from "@/src/features/app/checkout/address";
import { useCheckoutAddressPicker } from "@/src/features/app/checkout/useCheckoutAddressPicker";

type CheckoutAddressSelectorProps = {
  addresses: CheckoutAddress[];
  selectedAddress?: CheckoutAddress;
  phone?: string;
  disabled: boolean;
  loading: boolean;
  initialLoading: boolean;
  error: string;
  hasMore: boolean;
  onSelectAddress: (id: number) => void;
  onAddAddress: () => void;
  onRetry: () => void;
  onMore: () => void;
};

export const CheckoutAddressSelector = (props: CheckoutAddressSelectorProps) => {
  const picker = useCheckoutAddressPicker(props.onSelectAddress);

  if (props.initialLoading) {
    return (
      <View className="gap-3 rounded-lg border border-border bg-white p-4">
        <Text className="text-[18px] font-semibold text-ink">Delivery Address</Text>
        <ActivityIndicator
          accessibilityLabel="Loading delivery addresses"
          color={themeColors.primary}
        />
      </View>
    );
  }

  return (
    <View className="gap-3 rounded-lg border border-border bg-white p-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-[18px] font-semibold text-ink">Delivery Address</Text>
        {props.addresses.length ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: picker.expanded }}
            className="justify-center"
            hitSlop={10}
            disabled={props.disabled || props.loading}
            onPress={picker.toggle}
          >
            <Text className="text-base font-medium text-primary-500 underline">
              {picker.expanded ? "Done" : "Change"}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {props.selectedAddress ? (
        <View className="gap-0.5">
          <Text className="text-base font-semibold text-ink">
            {props.selectedAddress.address_types?.display_name ?? "Saved address"}
          </Text>
          <Text className="font-sans text-sm leading-6 text-muted">
            {formatAddress(props.selectedAddress)}
          </Text>
          {props.phone ? (
            <View className="flex-row items-center gap-1">
              <Phone size={16} color={themeColors.muted} />
              <Text className="font-sans text-sm text-muted">{props.phone}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {props.error ? (
        <View className="gap-2">
          <Text className="font-sans text-sm text-muted">{props.error}</Text>
          <Pressable onPress={props.onRetry} accessibilityRole="button">
            <Text className="text-sm font-medium text-primary-500">Try again</Text>
          </Pressable>
        </View>
      ) : picker.expanded || !props.selectedAddress ? (
        <View className="gap-2">
          {props.addresses.map((address) => (
            <Pressable
              key={address.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: address.id === props.selectedAddress?.id }}
              disabled={props.disabled}
              onPress={() => picker.select(address.id)}
              className={`gap-1 rounded-md border p-4 ${address.id === props.selectedAddress?.id ? "border-primary-500" : "border-border"}`}
            >
              <Text className="text-base font-medium text-ink">
                {address.address_types?.display_name ?? "Saved address"}
              </Text>
              <Text className="font-sans text-sm leading-6 text-muted">{formatAddress(address)}</Text>
            </Pressable>
          ))}
          {!props.addresses.length ? (
            <View className="flex-row items-center gap-2">
              <MapPin size={18} color={themeColors.muted} />
              <Text className="flex-1 font-sans text-sm text-muted">
                Add a delivery address to place your order.
              </Text>
            </View>
          ) : null}
          {props.hasMore ? (
            <Pressable onPress={props.onMore} disabled={props.loading || props.disabled} accessibilityRole="button">
              <Text className="text-base font-medium text-primary-500">More addresses</Text>
            </Pressable>
          ) : null}
          {picker.expanded || !props.addresses.length ? (
            <Pressable
              className="min-h-11 flex-row items-center gap-1"
              accessibilityRole="button"
              disabled={props.disabled}
              onPress={props.onAddAddress}
            >
              <Plus size={18} color={themeColors.primary} />
              <Text className="text-base font-semibold text-primary-500">Add address</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};
