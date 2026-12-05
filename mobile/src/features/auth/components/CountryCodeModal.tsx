import { FlatList, Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { themeColors } from "@/src/constants/theme";
import { CountryFlag } from "@/src/features/auth/components/CountryFlag";
import type { PhoneCountry } from "@/src/features/auth/usePhoneCountries";

type CountryCodeModalProps = {
  countries: PhoneCountry[];
  selectedCountryId?: number;
  visible: boolean;
  onClose: () => void;
  onSelect: (countryId: number) => void;
};

export function CountryCodeModal({
  countries,
  selectedCountryId,
  visible,
  onClose,
  onSelect,
}: CountryCodeModalProps) {
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <View className="flex-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close country calling codes"
          className="absolute inset-0 bg-black/50"
          onPress={onClose}
        />
        <SafeAreaView
          pointerEvents="box-none"
          className="flex-1 justify-center px-4"
        >
          <View
            accessibilityViewIsModal
            className="mx-auto w-full max-w-[448px] rounded-xl bg-white p-4"
          >
            <View className="mb-2 flex-row items-center justify-between">
              <Text
                accessibilityRole="header"
                className="flex-1 font-semibold text-lg text-ink"
              >
                Country calling code
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                className="size-11 items-center justify-center rounded-full bg-surface"
              >
                <Ionicons name="close" color={themeColors.text} size={20} />
              </Pressable>
            </View>
            <FlatList
              className="max-h-[320px] grow-0"
              data={countries}
              keyExtractor={(country) => String(country.id)}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const selected = selectedCountryId === item.id;

                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${item.countryCode} ${item.callingCode}`}
                    onPress={() => {
                      onSelect(item.id);
                      onClose();
                    }}
                    className={`min-h-14 flex-row items-center gap-3 rounded-lg px-4 py-4 ${selected ? "bg-primary-50" : "bg-white"}`}
                  >
                    <CountryFlag country={item} />
                    <Text className="flex-1 font-medium text-base text-ink">
                      {item.countryCode}
                    </Text>
                    <Text className="font-semibold text-base text-ink">
                      {item.callingCode}
                    </Text>
                    {selected ? (
                      <Ionicons
                        name="checkmark"
                        color={themeColors.primary}
                        size={20}
                      />
                    ) : null}
                  </Pressable>
                );
              }}
            />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
