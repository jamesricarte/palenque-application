import { Circle, CircleDot, MapPin, Plus } from "lucide-react-native";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import {
  formatAddress,
  type CheckoutAddress,
} from "@/src/features/app/checkout/address";

type CheckoutAddressSelectorProps = {
  addresses: CheckoutAddress[];
  selectedAddress?: CheckoutAddress;
  disabled: boolean;
  loading: boolean;
  error: string;
  hasMore: boolean;
  onSelectAddress: (id: number) => void;
  onAddAddress: () => void;
  onRetry: () => void;
  onMore: () => void;
};

export const CheckoutAddressSelector = (
  props: CheckoutAddressSelectorProps,
) => (
  <View className="gap-2">
    <View className="flex-row items-center justify-between gap-3">
      <Text className="text-[18px] font-semibold text-brandBlack-500">
        Delivery address
      </Text>
      <Pressable
        className="min-h-11 flex-row items-center gap-1"
        accessibilityRole="button"
        accessibilityLabel="Add address"
        disabled={props.disabled || props.loading}
        onPress={props.onAddAddress}
      >
        <Plus size={18} color={themeColors.primary} />
        <Text className="text-base font-semibold text-primary-500">
          Add address
        </Text>
      </Pressable>
    </View>

    {props.loading && !props.addresses.length ? (
      <ActivityIndicator
        className="self-start"
        size="small"
        color={themeColors.primary}
      />
    ) : props.error ? (
      <View className="gap-1 rounded-lg border border-white-600 p-4">
        <Text className="font-sans text-base text-white-700">
          {props.error}
        </Text>
        <Pressable
          onPress={props.onRetry}
          accessibilityRole="button"
          className="min-h-11 justify-center self-start"
        >
          <Text className="text-base font-semibold text-primary-500">
            Try again
          </Text>
        </Pressable>
      </View>
    ) : props.addresses.length ? (
      <View className="gap-2">
        {props.addresses.map((address) => {
          const selected = address.id === props.selectedAddress?.id;

          return (
            <Pressable
              key={address.id}
              className={`flex-row items-center gap-3 rounded-lg border bg-white p-4 ${selected ? "border-primary-500" : "border-white-600"}`}
              disabled={props.disabled}
              accessibilityRole="radio"
              aria-checked={selected}
              accessibilityState={{ checked: selected }}
              onPress={() => props.onSelectAddress(address.id)}
            >
              {selected ? (
                <CircleDot
                  size={21}
                  color={selected ? themeColors.primary : themeColors.muted}
                />
              ) : (
                <Circle
                  size={21}
                  color={selected ? themeColors.primary : themeColors.muted}
                />
              )}
              <View className="flex-1 gap-1">
                <Text className="text-base font-semibold text-brandBlack-500">
                  {address.address_types?.display_name ?? "Saved address"}
                </Text>
                <Text className="font-sans text-sm leading-6 text-white-700">
                  {formatAddress(address)}
                </Text>
              </View>
            </Pressable>
          );
        })}
        {props.hasMore ? (
          <Pressable
            onPress={props.onMore}
            disabled={props.loading || props.disabled}
            accessibilityRole="button"
            className="min-h-11 items-center justify-center rounded-lg border border-white-600"
          >
            <Text className="text-base font-semibold text-primary-500">
              {props.loading ? "Loading addresses…" : "More addresses"}
            </Text>
          </Pressable>
        ) : null}
      </View>
    ) : (
      <View className="flex-row items-center gap-3 rounded-lg border border-white-600 bg-white p-4">
        <MapPin size={22} color={themeColors.muted} />
        <Text className="flex-1 font-sans text-base leading-6 text-white-700">
          Add a delivery address to place your order.
        </Text>
      </View>
    )}
  </View>
);
