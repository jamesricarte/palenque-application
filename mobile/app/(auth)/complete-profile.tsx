import { themeColors } from "@/src/constants/theme";
import React from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  Modal,
  ScrollView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useCompleteProfile } from "@/src/features/auth/useCompleteProfile";
import { SafeAreaView } from "react-native-safe-area-context";
import LocationMap from "@/src/features/auth/components/LocationMap";

const CompleteProfileScreen = () => {
  const router = useRouter();

  const completeProfile = useCompleteProfile();

  const inputBorder = completeProfile.error
    ? "border-red-500"
    : "border-border";

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 mx-4 pt-3">
        {/* Top bar */}
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => router.back()}
            className="items-center justify-center w-10 h-10 rounded-full bg-surface"
          >
            <Ionicons name="chevron-back" size={24} color={themeColors.text} />
          </Pressable>

          <Text className="font-sans text-base text-black">Step 3 of 3</Text>
        </View>

        {/* Content */}
        <View className="mt-10">
          <Text className="text-[26px] font-bold text-ink">
            Complete your profile
          </Text>
          <Text className="font-sans mt-2 text-base leading-6 text-muted">
            Enter the required details.
          </Text>

          {/* First Name */}
          <TextInput
            value={completeProfile.firstName}
            onChangeText={(value) => {
              if (completeProfile.error) completeProfile.setError("");
              completeProfile.setFirstName(value);
            }}
            placeholder="First Name"
            placeholderTextColor={themeColors.muted}
            className={`font-sans w-full text-base text-ink border border-border rounded-lg p-4 pr-12 mt-8 ${inputBorder}`}
            autoCapitalize="words"
          />

          {/* Last Name */}
          <TextInput
            value={completeProfile.lastName}
            onChangeText={(value) => {
              if (completeProfile.error) completeProfile.setError("");
              completeProfile.setLastName(value);
            }}
            placeholder="Last Name"
            placeholderTextColor={themeColors.muted}
            className={`font-sans w-full text-base text-ink border border-border rounded-lg p-4 pr-12 mt-4 ${inputBorder}`}
            autoCapitalize="words"
          />

          {/* Email (Optional) */}
          <TextInput
            value={completeProfile.email}
            onChangeText={(value) => {
              if (completeProfile.error) completeProfile.setError("");
              completeProfile.setEmail(value);
            }}
            placeholder="Email Address (Optional)"
            placeholderTextColor={themeColors.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            className={`font-sans w-full text-base text-ink border border-border rounded-lg p-4 pr-12 mt-4 ${inputBorder}`}
          />

          {/* Delivery Address Button */}
          <View className="relative mt-4">
            <Pressable
              onPress={() => {
                if (completeProfile.error) completeProfile.setError("");
                completeProfile.openAddressModal();
              }}
              className={`w-full border rounded-lg p-4 pr-12 ${inputBorder}`}
            >
              <Text
                className={`font-sans text-lg ${
                  completeProfile.hasSelectedAddress
                    ? "text-black"
                    : "text-muted"
                }`}
                numberOfLines={2}
              >
                {completeProfile.hasSelectedAddress
                  ? completeProfile.deliveryAddress
                  : "Delivery Address"}
              </Text>
            </Pressable>

            <View className="absolute -translate-y-1/2 right-4 top-1/2">
              <Ionicons name="location" size={22} color={themeColors.muted} />
            </View>
          </View>

          {completeProfile.error ? (
            <Text className="font-sans mt-4 text-red-500">
              {completeProfile.error}
            </Text>
          ) : null}

          {/* Save button */}
          <Pressable
            className={`mt-8 py-4 rounded-lg ${
              !completeProfile.loading && completeProfile.isComplete
                ? "bg-primary-500"
                : "bg-brandBlack-200"
            }`}
            onPress={completeProfile.handleSave}
            disabled={completeProfile.loading || !completeProfile.isComplete}
          >
            {!completeProfile.loading ? (
              <Text className="text-base font-semibold text-center text-white">
                Save &amp; Continue
              </Text>
            ) : (
              <ActivityIndicator size="small" color={themeColors.white} />
            )}
          </Pressable>
        </View>
      </View>

      <Modal
        visible={completeProfile.isAddressModalVisible}
        transparent
        animationType="slide"
        onRequestClose={completeProfile.closeAddressModal}
      >
        <View className="justify-end flex-1 bg-black/40">
          <Pressable
            className="absolute inset-0"
            onPress={completeProfile.closeAddressModal}
            accessibilityRole="button"
            accessibilityLabel="Close delivery address"
          />
          <View className="h-[90%] bg-white rounded-t-[30px] overflow-hidden">
            {/* Modal Header */}
            <View className="flex-row items-center justify-between px-5 pt-5 pb-4 border-b border-border">
              <View>
                <Text className="text-[22px] font-semibold text-black">
                  Set Delivery Address
                </Text>
                <Text className="font-sans mt-1 text-[15px] text-muted">
                  {Platform.OS === "web"
                    ? "Enter coordinates or use your current location."
                    : "Tap on the map to pin your exact location."}
                </Text>
              </View>

              <Pressable
                onPress={completeProfile.closeAddressModal}
                hitSlop={10}
              >
                <Ionicons name="close" size={28} color={themeColors.text} />
              </Pressable>
            </View>

            {/* Map */}
            <View className="h-[38%] border-b border-border">
              {completeProfile.isLoadingLocation ? (
                <View className="items-center justify-center flex-1">
                  <ActivityIndicator size="large" color={themeColors.primary} />
                  <Text className="font-sans mt-3 text-[15px] text-muted">
                    Getting your location...
                  </Text>
                </View>
              ) : (
                <>
                  <LocationMap
                    region={completeProfile.mapRegion}
                    onPress={completeProfile.handleMapPress}
                    selectedCoordinate={completeProfile.selectedCoordinate}
                  />

                  <Pressable
                    onPress={completeProfile.handleUseCurrentLocation}
                    className="absolute flex-row items-center px-4 py-3 bg-white rounded-lg right-4 top-4"
                  >
                    <Ionicons
                      name="locate"
                      size={18}
                      color={themeColors.primary}
                    />
                    <Text className="ml-2 text-[14px] font-medium text-primary-500">
                      Use Current
                    </Text>
                  </Pressable>
                </>
              )}
            </View>

            <ScrollView
              className="flex-1"
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 20,
                paddingBottom: 30,
              }}
              showsVerticalScrollIndicator={false}
            >
              {/* Address Type */}
              <View className="mb-6">
                <Text className="text-[18px] font-semibold text-black">
                  Address Type
                </Text>

                <View className="flex-row flex-wrap gap-2 mt-3">
                  {completeProfile.addressTypes.map((type) => {
                    const isActive =
                      completeProfile.selectedAddressTypeId === type.id;

                    return (
                      <Pressable
                        key={type.id}
                        onPress={() => {
                          if (completeProfile.error)
                            completeProfile.setError("");
                          completeProfile.setSelectedAddressTypeId(type.id);
                        }}
                        className={`px-4 py-2 rounded-lg border ${
                          isActive
                            ? "bg-primary-500 border-primary-500"
                            : "bg-white border-border"
                        }`}
                      >
                        <Text
                          className={`font-sans text-[14px] ${
                            isActive ? "text-white" : "text-black"
                          }`}
                        >
                          {type.display_name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Auto-filled Address Fields */}
              <View>
                <Text className="mb-4 text-[18px] font-semibold text-black">
                  Address Details
                </Text>

                {completeProfile.isReverseGeocoding ? (
                  <View className="flex-row items-center p-4 mb-4 rounded-lg bg-brandBlack-50">
                    <ActivityIndicator
                      size="small"
                      color={themeColors.primary}
                    />
                    <Text className="font-sans ml-3 text-[14px] text-muted">
                      Getting address details...
                    </Text>
                  </View>
                ) : null}

                <TextInput
                  value={completeProfile.streetAddress}
                  onChangeText={(value) => {
                    if (completeProfile.error) completeProfile.setError("");
                    completeProfile.setStreetAddress(value);
                  }}
                  placeholder="Street Address"
                  placeholderTextColor={themeColors.muted}
                  className={`font-sans w-full text-base text-ink border rounded-lg p-4 mt-0 ${
                    completeProfile.error ? "border-red-500" : "border-border"
                  }`}
                />

                <TextInput
                  value={completeProfile.barangay}
                  onChangeText={(value) => {
                    if (completeProfile.error) completeProfile.setError("");
                    completeProfile.setBarangay(value);
                  }}
                  placeholder="Barangay"
                  placeholderTextColor={themeColors.muted}
                  className={`font-sans w-full text-base text-ink border rounded-lg p-4 mt-4 ${
                    completeProfile.error ? "border-red-500" : "border-border"
                  }`}
                />

                <TextInput
                  value={completeProfile.city}
                  onChangeText={(value) => {
                    if (completeProfile.error) completeProfile.setError("");
                    completeProfile.setCity(value);
                  }}
                  placeholder="City / Municipality"
                  placeholderTextColor={themeColors.muted}
                  className={`font-sans w-full text-base text-ink border rounded-lg p-4 mt-4 ${
                    completeProfile.error ? "border-red-500" : "border-border"
                  }`}
                />

                <TextInput
                  value={completeProfile.province}
                  onChangeText={(value) => {
                    if (completeProfile.error) completeProfile.setError("");
                    completeProfile.setProvince(value);
                  }}
                  placeholder="Province"
                  placeholderTextColor={themeColors.muted}
                  className={`font-sans w-full text-base text-ink border rounded-lg p-4 mt-4 ${
                    completeProfile.error ? "border-red-500" : "border-border"
                  }`}
                />

                <TextInput
                  value={completeProfile.postalCode}
                  onChangeText={(value) => {
                    if (completeProfile.error) completeProfile.setError("");
                    completeProfile.setPostalCode(value);
                  }}
                  placeholder="Postal Code"
                  placeholderTextColor={themeColors.muted}
                  keyboardType="numeric"
                  className={`font-sans w-full text-base text-ink border rounded-lg p-4 mt-4 ${
                    completeProfile.error ? "border-red-500" : "border-border"
                  }`}
                />
              </View>

              <Pressable
                onPress={completeProfile.closeAddressModal}
                className="items-center justify-center py-4 mt-6 rounded-lg bg-primary-500"
              >
                <Text className="text-base font-semibold text-white">
                  Confirm Address
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default CompleteProfileScreen;
