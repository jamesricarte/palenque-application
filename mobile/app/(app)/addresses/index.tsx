import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themeColors } from "@/src/constants/theme";
import { DeleteAddressModal } from "@/src/features/app/addresses/components/DeleteAddressModal";
import { useAddresses } from "@/src/features/app/addresses/useAddresses";
import { formatAddress } from "@/src/features/app/checkout/address";
import { OrderingHeader } from "@/src/features/app/ordering/components/OrderingHeader";

const AddressesScreen = () => {
  const addresses = useAddresses();

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />
      <OrderingHeader title="My Address" onBack={addresses.handleBack} />
      {addresses.loading ? (
        <View
          className="flex-1 gap-4 p-4"
          accessibilityLabel="Loading addresses"
        >
          <View className="h-32 rounded-lg bg-border" />
          <View className="h-32 rounded-lg bg-border" />
          <ActivityIndicator color={themeColors.primary} />
        </View>
      ) : (
        <FlatList
          data={addresses.addresses}
          keyExtractor={(address) => String(address.id)}
          contentContainerClassName="gap-4 p-4"
          ListHeaderComponent={
            addresses.error ? (
              <View className="gap-2 rounded-lg border border-border bg-white p-4">
                <Text
                  className="font-sans text-base text-danger"
                  accessibilityRole="alert"
                >
                  {addresses.error}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={addresses.retry}
                  className="min-h-11 justify-center"
                >
                  <Text className="text-base font-semibold text-primary-500">
                    Try again
                  </Text>
                </Pressable>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            !addresses.error ? (
              <View className="items-center gap-3 py-16">
                <Ionicons
                  name="location-outline"
                  size={40}
                  color={themeColors.muted}
                />
                <Text className="text-lg font-semibold text-ink">
                  {addresses.userId
                    ? "No saved addresses"
                    : "Sign in to manage addresses"}
                </Text>
                <Text className="text-center font-sans text-base leading-6 text-muted">
                  {addresses.userId
                    ? "Add a delivery address for your next market order."
                    : "Your delivery addresses will appear here."}
                </Text>
              </View>
            ) : undefined
          }
          renderItem={({ item: address }) => (
            <View className="gap-3 rounded-lg border border-border bg-white p-4">
              <View className="flex-row items-center justify-between gap-3">
                <Text className="flex-1 text-lg font-semibold text-ink">
                  {address.address_types?.display_name ?? "Saved address"}
                </Text>
                {address.is_default ? (
                  <Text className="rounded-full bg-secondary-500/10 px-3 py-1 text-xs font-medium text-secondary-500">
                    Default
                  </Text>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Edit ${formatAddress(address)}`}
                onPress={() => addresses.handleEdit(address.id)}
              >
                <Text className="font-sans text-base leading-6 text-muted">
                  {formatAddress(address)}
                </Text>
              </Pressable>
              <View className="flex-row justify-end gap-5 border-t border-border pt-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${address.address_types?.display_name ?? "address"}`}
                  className="min-h-11 justify-center"
                  onPress={() => addresses.handleEdit(address.id)}
                >
                  <Text className="text-base font-semibold text-primary-500">
                    Edit
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${address.address_types?.display_name ?? "address"}`}
                  className="min-h-11 justify-center"
                  onPress={() => addresses.requestDeletion(address)}
                >
                  <Text className="text-base font-semibold text-danger">
                    Delete
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
          ListFooterComponent={
            addresses.hasMore ? (
              <Pressable
                accessibilityRole="button"
                className="min-h-14 items-center justify-center rounded-lg border border-border bg-white"
                disabled={addresses.fetching}
                onPress={addresses.loadMore}
              >
                <Text className="text-base font-semibold text-primary-500">
                  {addresses.fetching ? "Loading addresses…" : "More addresses"}
                </Text>
              </Pressable>
            ) : undefined
          }
        />
      )}
      <View className="border-t border-border bg-white px-4 py-5">
        <Pressable
          accessibilityRole="button"
          className="min-h-14 items-center justify-center rounded-lg bg-primary-500 px-4 py-4"
          onPress={addresses.handleAdd}
        >
          <Text className="text-lg font-semibold text-white">
            {addresses.userId ? "Add address" : "Sign in"}
          </Text>
        </Pressable>
      </View>

      {/* Modals */}
      {addresses.deletionTarget && addresses.userId ? (
        <DeleteAddressModal
          address={addresses.deletionTarget}
          userId={addresses.userId}
          onClose={addresses.cancelDeletion}
          onDeleted={addresses.handleDeleted}
        />
      ) : null}
    </SafeAreaView>
  );
};

export default AddressesScreen;
