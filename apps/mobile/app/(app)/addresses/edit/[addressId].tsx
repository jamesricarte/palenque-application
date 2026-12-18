import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themeColors } from "@/src/constants/theme";
import { AddressFormFields } from "@/src/features/app/addresses/components/AddressFormFields";
import { DefaultAddressPrompt } from "@/src/features/app/addresses/components/DefaultAddressPrompt";
import { useEditAddress } from "@/src/features/app/addresses/edit/useEditAddress";
import { OrderingHeader } from "@/src/features/app/ordering/components/OrderingHeader";

const EditAddressScreen = () => {
  const form = useEditAddress();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="dark" />
      <OrderingHeader title="Edit address" onBack={form.handleBack} />
      {form.loading ? (
        <View className="flex-1 gap-4 p-4">
          <View className="h-14 rounded-lg bg-surface" />
          <View className="h-64 rounded-lg bg-surface" />
          <ActivityIndicator color={themeColors.primary} />
        </View>
      ) : form.loadError ? (
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text className="text-center font-sans text-base text-muted">
            {form.loadError}
          </Text>
          <Pressable
            accessibilityRole="button"
            className="min-h-11 justify-center"
            onPress={form.retry}
          >
            <Text className="text-base font-semibold text-primary-500">
              Try again
            </Text>
          </Pressable>
        </View>
      ) : (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="p-4 pb-6"
            showsVerticalScrollIndicator={false}
          >
            <AddressFormFields form={form} />
          </ScrollView>
          <View className="gap-3 border-t border-border bg-white px-4 py-5">
            {form.error ? (
              <Text
                accessibilityRole="alert"
                className="font-sans text-sm leading-5 text-danger"
              >
                {form.error}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{
                disabled: !form.canSave,
                busy: form.saving,
              }}
              disabled={!form.canSave}
              onPress={form.save}
              className={`min-h-14 items-center justify-center rounded-lg bg-primary-500 px-4 py-4 ${form.canSave ? "" : "opacity-50"}`}
            >
              {form.saving ? (
                <ActivityIndicator color={themeColors.white} />
              ) : (
                <Text className="text-lg font-semibold text-white">
                  Save address
                </Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}

      {/* Modals */}
      {form.defaultConfirmation ? (
        <DefaultAddressPrompt
          address={form.defaultConfirmation.label}
          saving={form.saving}
          error={form.error}
          onConfirm={form.confirmDefault}
          onClose={form.cancelDefault}
        />
      ) : null}
    </SafeAreaView>
  );
};

export default EditAddressScreen;
