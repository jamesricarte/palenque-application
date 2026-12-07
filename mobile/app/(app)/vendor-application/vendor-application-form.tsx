import { themeColors } from "@/src/constants/theme";
import React from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Modal,
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { OptionBottomSheet } from "@/src/components/ui/OptionBottomSheet";
import { useVendorApplicationForm } from "@/src/features/app/vendor-application/useVendorApplicationForm";

const VendorApplicationFormScreen = () => {
  const application = useVendorApplicationForm();

  const birthDatePickerValue =
    application.form.birth_date ?? new Date(2000, 0, 1);

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />

      <View className="flex-1 bg-white">
        {/* Header */}
        <View className="flex-row items-center px-4 py-4 border-b border-white-600 bg-white">
          <Pressable onPress={application.handleBack} className="pr-3">
            <Ionicons name="arrow-back" size={22} color={themeColors.text} />
          </Pressable>

          <Text className="text-lg font-semibold text-brandBlack-500">
            Vendor Application
          </Text>
        </View>

        <View className="justify-between flex-1">
          <View className="px-4 pt-4">
            <Text className="font-sans mb-6 text-base text-brandBlack-500">
              Enter the needed details below.
            </Text>

            <View className="mb-4 px-4 py-4 rounded-lg bg-surface border border-white-600">
              <Text className="font-sans text-base text-white-700">
                {application.userFullName || "Name"}
              </Text>
            </View>

            <View className="flex-row gap-3 mb-4">
              <View className="flex-1 px-4 py-4 rounded-lg bg-surface border border-white-600">
                <Text className="font-sans text-base text-white-700">
                  {application.userPhone || "Phone Number"}
                </Text>
              </View>

              <Pressable
                onPress={application.openBirthDatePicker}
                className="flex-row items-center justify-between flex-1 px-4 py-4 bg-white border rounded-lg border-white-600"
              >
                <Text
                  className={`font-sans text-base ${application.formattedBirthDate ? "text-brandBlack-500" : "text-white-700"}`}
                >
                  {application.formattedBirthDate || "Birthdate"}
                </Text>

                <Ionicons
                  name="calendar-outline"
                  size={18}
                  color={themeColors.muted}
                />
              </Pressable>
            </View>

            <Pressable
              onPress={application.toggleMarketDropdown}
              disabled={application.loading}
              accessibilityRole="button"
              accessibilityLabel="Public Market"
              accessibilityState={{
                expanded: application.isMarketDropdownOpen,
              }}
              className="flex-row items-center justify-between rounded-lg border border-border bg-white px-4 py-4"
            >
              <Text
                className={`font-sans text-base ${application.selectedMarket ? "text-ink" : "text-muted"}`}
              >
                {application.selectedMarket?.name || "Public Market"}
              </Text>
              <Ionicons
                name="chevron-down"
                size={20}
                color={themeColors.muted}
              />
            </Pressable>

            {application.error ? (
              <Text className="font-sans mt-4 text-sm text-red-500">
                {application.error}
              </Text>
            ) : null}
          </View>

          <View className="px-4 pt-5 pb-6 bg-white border-t border-white-600">
            <Pressable
              onPress={application.handleSubmit}
              disabled={application.loading || application.marketsLoading}
              className={`items-center justify-center py-4 bg-primary-500 rounded-lg ${application.loading || application.marketsLoading ? "opacity-70" : "opacity-100"}`}
            >
              {!application.loading ? (
                <Text className="text-lg font-semibold text-white">
                  Submit Application
                </Text>
              ) : (
                <ActivityIndicator size="small" color={themeColors.white} />
              )}
            </Pressable>
          </View>
        </View>

        {/* Modals */}
        <OptionBottomSheet
          visible={application.isMarketDropdownOpen}
          title="Select public market"
          items={application.markets}
          selectedId={application.selectedMarket?.id}
          onClose={application.closeMarketDropdown}
          onSelect={(market) => application.handleMarketSelect(market.id)}
          keyExtractor={(market) => market.id}
          labelExtractor={(market) => market.name}
          isItemDisabled={(market) => market.status === "closed"}
          descriptionExtractor={(market) =>
            market.status === "closed" ? "Closed" : undefined
          }
          loading={application.marketsLoading}
          error={application.marketsError}
          onRetry={application.fetchMarkets}
          emptyText="No markets available right now."
        />

        {Platform.OS === "android" && application.isBirthDatePickerOpen ? (
          <DateTimePicker
            value={birthDatePickerValue}
            mode="date"
            display="default"
            maximumDate={new Date()}
            onChange={(_event, selectedDate) => {
              application.closeBirthDatePicker();

              if (selectedDate) {
                application.handleBirthDateChange(selectedDate);
              }
            }}
          />
        ) : null}

        <Modal
          visible={Platform.OS === "ios" && application.isBirthDatePickerOpen}
          transparent
          animationType="slide"
          onRequestClose={application.closeBirthDatePicker}
        >
          <View className="justify-end flex-1 bg-black/20">
            <Pressable
              onPress={application.closeBirthDatePicker}
              className="flex-1"
            />
            <View className="px-4 pt-4 pb-8 bg-white rounded-t-3xl">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-lg font-semibold text-brandBlack-500">
                  Select Birthdate
                </Text>

                <Pressable onPress={application.closeBirthDatePicker}>
                  <Text className="text-base font-medium text-primary-500">
                    Done
                  </Text>
                </Pressable>
              </View>

              <DateTimePicker
                value={birthDatePickerValue}
                mode="date"
                display="spinner"
                maximumDate={new Date()}
                onChange={(_event, selectedDate) => {
                  if (selectedDate) {
                    application.handleBirthDateChange(selectedDate);
                  }
                }}
              />
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

export default VendorApplicationFormScreen;
