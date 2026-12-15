import { Circle, CircleDot, CloudOff, MapPin, X } from "lucide-react-native";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { themeColors } from "@/src/constants/theme";
import {
  formatAddress,
  type CheckoutAddress,
} from "@/src/features/app/checkout/address";
import { useOptionBottomSheet } from "@/src/hooks/modals/useOptionBottomSheet";

type DeliveryAddressSheetProps = {
  visible: boolean;
  addresses: CheckoutAddress[];
  selectedAddressId: number | null;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: string;
  moreError: boolean;
  onClose: () => void;
  onSelect: (addressId: number) => void;
  onAddAddress: () => void;
  onRetry: () => void;
  onMore: () => void;
};

export const DeliveryAddressSheet = (props: DeliveryAddressSheetProps) => {
  const sheet = useOptionBottomSheet({
    visible: props.visible,
    onClose: props.onClose,
  });
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={sheet.mounted}
      transparent
      animationType="none"
      onRequestClose={sheet.handleClose}
      statusBarTranslucent
    >
      <View className="flex-1 justify-end">
        <Animated.View
          className="absolute inset-0 bg-black/40"
          style={{ opacity: sheet.opacity }}
        >
          <Pressable
            className="flex-1"
            onPress={sheet.handleClose}
            accessibilityRole="button"
            accessibilityLabel="Close delivery address selection"
          />
        </Animated.View>

        <Animated.View
          className="max-h-[75%] rounded-t-3xl bg-white"
          style={{
            paddingBottom: Math.max(insets.bottom, 16),
            transform: [{ translateY: sheet.translateY }],
          }}
          onLayout={sheet.handleLayout}
          accessibilityViewIsModal
        >
          <View className="px-4 pb-4">
            <View
              {...sheet.panHandlers}
              collapsable={false}
              className="pt-3 pb-4"
            >
              <View className="h-1 w-10 self-center rounded-full bg-border" />
            </View>
            <View className="flex-row items-center justify-between gap-4">
              <View
                {...sheet.panHandlers}
                collapsable={false}
                className="flex-1"
              >
                <Text
                  accessibilityRole="header"
                  className="text-lg font-semibold text-ink"
                >
                  Delivery address
                </Text>
              </View>
              <Pressable
                onPress={sheet.handleClose}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Close delivery address selection"
              >
                <X size={24} color={themeColors.muted} />
              </Pressable>
            </View>
          </View>

          {props.loading && props.addresses.length === 0 ? (
            <View className="items-center gap-3 px-4 py-10">
              <ActivityIndicator color={themeColors.primary} />
              <Text className="font-sans text-sm text-muted">
                Loading your addresses…
              </Text>
            </View>
          ) : props.error ? (
            <View className="items-center gap-3 px-5 py-8">
              <CloudOff size={32} color={themeColors.muted} />
              <Text
                className="text-center font-sans text-sm text-danger"
                accessibilityRole="alert"
              >
                {props.error}
              </Text>
              <Pressable
                onPress={props.onRetry}
                accessibilityRole="button"
                className="min-h-11 justify-center px-4"
              >
                <Text className="font-medium text-primary-500">Try again</Text>
              </Pressable>
            </View>
          ) : props.addresses.length === 0 ? (
            <View className="items-center px-5 pb-7 pt-5">
              <MapPin size={36} color={themeColors.muted} />
              <Text className="mt-3 text-lg font-semibold text-ink">
                No delivery address yet
              </Text>
              <Text className="mt-2 text-center font-sans text-sm leading-6 text-muted">
                Add an address to choose where your market order will be
                delivered.
              </Text>
              <Pressable
                onPress={props.onAddAddress}
                accessibilityRole="button"
                className="mt-5 min-h-12 w-full items-center justify-center rounded-lg bg-primary-500 px-4"
              >
                <Text className="text-base font-semibold text-white">
                  Add address
                </Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              className="grow-0 shrink"
              data={props.addresses}
              keyExtractor={(address) => String(address.id)}
              showsVerticalScrollIndicator={false}
              onEndReached={
                props.hasMore && !props.moreError ? props.onMore : undefined
              }
              onEndReachedThreshold={0.3}
              renderItem={({ item: address }) => {
                const selected = address.id === props.selectedAddressId;

                return (
                  <Pressable
                    onPress={() => props.onSelect(address.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    className="min-h-16 flex-row items-center gap-3 border-t border-border px-4 py-4"
                  >
                    {selected ? (
                      <CircleDot
                        size={22}
                        color={
                          selected ? themeColors.primary : themeColors.muted
                        }
                      />
                    ) : (
                      <Circle
                        size={22}
                        color={
                          selected ? themeColors.primary : themeColors.muted
                        }
                      />
                    )}
                    <View className="flex-1 gap-1">
                      <View className="flex-row items-center gap-2">
                        <Text className="text-base font-semibold text-ink">
                          {address.address_types?.display_name ??
                            "Saved address"}
                        </Text>
                        {address.is_default ? (
                          <Text className="rounded-full bg-secondary-500/10 px-2 py-0.5 text-xs font-medium text-secondary-500">
                            Default
                          </Text>
                        ) : null}
                      </View>
                      <Text className="font-sans text-sm leading-5 text-muted">
                        {formatAddress(address)}
                      </Text>
                    </View>
                  </Pressable>
                );
              }}
              ListFooterComponent={
                props.loadingMore ? (
                  <ActivityIndicator
                    className="py-4"
                    color={themeColors.primary}
                    accessibilityLabel="Loading more addresses"
                  />
                ) : props.moreError ? (
                  <Pressable
                    onPress={props.onMore}
                    accessibilityRole="button"
                    className="min-h-12 items-center justify-center border-t border-border px-4"
                  >
                    <Text className="font-medium text-primary-500">
                      Try loading more addresses
                    </Text>
                  </Pressable>
                ) : undefined
              }
            />
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};
