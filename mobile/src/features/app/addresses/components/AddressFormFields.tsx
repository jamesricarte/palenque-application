import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Pressable,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import { themeColors } from "@/src/constants/theme";
import { AddressMap } from "@/src/features/app/addresses/components/AddressMap";
import type { useAddressForm } from "@/src/features/app/addresses/useAddressForm";

const addressFields = [
  {
    id: "street_address",
    label: "House number, street and building",
    maxLength: 180,
  },
  { id: "barangay", label: "Barangay", maxLength: 100 },
  { id: "city", label: "City or municipality", maxLength: 100 },
  { id: "province", label: "Province or region", maxLength: 100 },
  { id: "postal_code", label: "Postal code (optional)", maxLength: 12 },
] as const;

export const AddressFormFields = ({
  form,
}: {
  form: ReturnType<typeof useAddressForm>;
}) => (
  <View className="gap-5">
    <View className="gap-2">
      <Text className="text-lg font-semibold text-ink">Find your address</Text>
      <Text className="font-sans text-sm leading-5 text-muted">
        Search for a street or landmark, then select a result or tap the map to
        place your pin.
      </Text>
      <View className="flex-row items-center gap-2 rounded-lg border border-border bg-white px-3">
        <Ionicons name="search-outline" size={22} color={themeColors.primary} />
        <TextInput
          accessibilityLabel="Search for an address"
          placeholder="Search your address"
          placeholderTextColor={themeColors.muted}
          className="min-h-14 flex-1 font-sans text-base text-ink"
          value={form.query}
          onChangeText={form.setQuery}
          onSubmitEditing={form.submitSearch}
          returnKeyType="search"
          editable={!form.saving}
          maxLength={180}
        />
        {form.searching ? (
          <ActivityIndicator size="small" color={themeColors.primary} />
        ) : null}
      </View>
      {form.suggestions.length ? (
        <View className="rounded-lg border border-border bg-white">
          {form.suggestions.map((suggestion, index) => (
            <Pressable
              key={suggestion.placeId}
              accessibilityRole="button"
              disabled={form.saving}
              onPress={() => form.chooseSuggestion(suggestion)}
              className={`min-h-12 justify-center px-3 py-3 ${index ? "border-t border-border" : ""}`}
            >
              <Text className="font-sans text-sm leading-5 text-ink">
                {suggestion.description}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {form.searchError ? (
        <Text
          accessibilityLiveRegion="polite"
          className="font-sans text-sm text-muted"
        >
          {form.searchError}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        disabled={form.locating || form.resolving || form.saving}
        accessibilityLabel="Use my current location"
        accessibilityState={{ busy: form.locating }}
        onPress={form.useCurrentLocation}
        className="min-h-11 flex-row items-center gap-2 self-start"
      >
        {form.locating ? (
          <ActivityIndicator size="small" color={themeColors.primary} />
        ) : (
          <Ionicons
            name="locate-outline"
            size={21}
            color={themeColors.primary}
          />
        )}
        <Text className="text-base font-semibold text-primary-500">
          {form.locating ? "Finding your location…" : "Use my current location"}
        </Text>
      </Pressable>
      <AddressMap
        coordinate={form.coordinate}
        onSelect={form.selectCoordinate}
        available={form.mapAvailable}
      />
      {form.resolving ? (
        <View className="flex-row items-center gap-2 py-2">
          <ActivityIndicator size="small" color={themeColors.primary} />
          <Text className="font-sans text-sm text-muted">
            Finding this address…
          </Text>
        </View>
      ) : form.formattedLocation ? (
        <View className="flex-row items-start gap-2 rounded-lg bg-surface p-3">
          <Ionicons
            name="location-outline"
            size={20}
            color={themeColors.secondary}
          />
          <Text className="flex-1 font-sans text-sm leading-5 text-ink">
            {form.formattedLocation}
          </Text>
        </View>
      ) : null}
    </View>

    <View className="gap-4">
      <Text className="text-lg font-semibold text-ink">Address details</Text>
      <Text className="font-sans text-sm leading-5 text-muted">
        Check the selected address and add any missing details.
      </Text>
      {addressFields.map((field) => (
        <View key={field.id} className="gap-2">
          <Text className="text-base font-medium text-ink">{field.label}</Text>
          <TextInput
            className="min-h-14 rounded-lg border border-border bg-white p-4 font-sans text-base text-ink"
            accessibilityLabel={field.label}
            editable={!form.saving && !form.resolving}
            value={form.fields[field.id]}
            onChangeText={(value) => form.setField(field.id, value)}
            maxLength={field.maxLength}
            inputMode={field.id === "postal_code" ? "numeric" : "text"}
            autoCapitalize="words"
          />
        </View>
      ))}
    </View>

    <View className="gap-3">
      <Text className="text-lg font-semibold text-ink">Address type</Text>
      <View className="flex-row flex-wrap gap-2">
        {form.types.map((option) => (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            aria-checked={form.typeId === option.id}
            accessibilityState={{ checked: form.typeId === option.id }}
            onPress={() => form.setTypeId(option.id)}
            disabled={form.saving}
            className={`min-h-11 justify-center rounded-lg border px-4 py-2 ${form.typeId === option.id ? "border-primary-500 bg-primary-500/10" : "border-border bg-white"}`}
          >
            <Text
              className={`text-base font-medium ${form.typeId === option.id ? "text-primary-500" : "text-ink"}`}
            >
              {option.display_name}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>

    <View className="flex-row items-center gap-4 rounded-lg border border-border p-4">
      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold text-ink">
          Set as default address
        </Text>
        <Text className="font-sans text-sm leading-5 text-muted">
          Select this address automatically at checkout.
        </Text>
      </View>
      <Switch
        accessibilityLabel="Set as default address"
        accessibilityState={{
          checked: form.isDefault,
          disabled: form.saving || Boolean(form.defaultConfirmation),
        }}
        value={form.isDefault}
        onValueChange={form.setIsDefault}
        disabled={form.saving || Boolean(form.defaultConfirmation)}
        trackColor={{ false: themeColors.border, true: themeColors.primary }}
        thumbColor={themeColors.white}
      />
    </View>
  </View>
);
