import { useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { themeColors } from "@palenque/design-tokens";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { CountryCodeModal } from "@/src/features/auth/components/CountryCodeModal";
import { CountryFlag } from "@/src/features/auth/components/CountryFlag";
import type { PhoneCountry } from "@/src/features/auth/usePhoneCountries";

type AuthPhoneFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
  country?: PhoneCountry;
  countries: PhoneCountry[];
  onSelectCountry: (countryId: number) => void;
  loadingCountries: boolean;
  countryError: string;
  onRetryCountries: () => void;
  disabled?: boolean;
};

export function AuthPhoneField({
  value,
  onChangeText,
  onSubmit,
  country,
  countries,
  onSelectCountry,
  loadingCountries,
  countryError,
  onRetryCountries,
  disabled = false,
}: AuthPhoneFieldProps) {
  const cannotSelect = disabled || loadingCountries || countries.length === 0;

  const [isPickerOpen, setIsPickerOpen] = useState(false);

  return (
    <View className="gap-2">
      <View className="flex-row gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            country
              ? `Country calling code, ${country.countryCode} ${country.callingCode}`
              : "Country calling code"
          }
          accessibilityState={{
            disabled: cannotSelect,
            busy: loadingCountries,
            expanded: isPickerOpen,
          }}
          disabled={cannotSelect}
          onPress={() => {
            Keyboard.dismiss();
            setIsPickerOpen(true);
          }}
          className="flex-row items-center justify-center gap-1 rounded-lg bg-border px-3 py-2"
        >
          {loadingCountries ? (
            <ActivityIndicator color={themeColors.primary} size="small" />
          ) : country ? (
            <>
              <CountryFlag country={country} />
              <Text className="font-semibold text-lg text-ink">
                {country.callingCode}
              </Text>
            </>
          ) : (
            <Text className="font-semibold text-lg text-muted">Code</Text>
          )}
        </Pressable>

        <TextInput
          accessibilityLabel="Mobile number"
          accessibilityHint="Enter the number without the country calling code"
          placeholder="Mobile Number"
          placeholderTextColor={themeColors.muted}
          keyboardType="phone-pad"
          autoComplete="tel-national"
          returnKeyType="go"
          editable={!disabled}
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
          className="min-h-14 flex-1 rounded-lg border border-border p-4 font-sans text-base text-ink focus:border-primary-500"
        />
      </View>

      {countryError ? (
        <View>
          <AuthError message={countryError} />
          <Pressable
            accessibilityRole="button"
            disabled={loadingCountries}
            onPress={onRetryCountries}
            className="min-h-11 self-start justify-center"
          >
            <Text className="font-semibold text-base text-primary-600">
              Try again
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Modals */}
      <CountryCodeModal
        countries={countries}
        selectedCountryId={country?.id}
        visible={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelect={onSelectCountry}
      />
    </View>
  );
}
