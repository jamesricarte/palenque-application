import React from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

import { themeColors } from "@/src/constants/theme";
import { useProfileDetails } from "@/src/features/app/profile-details/useProfileDetails";
import { ImageSourceBottomSheet } from "@/src/components/ui/ImageSourceBottomSheet";
import { ProfileImageCropModal } from "@/src/components/ui/ProfileImageCropModal";
import { DeleteProfileImageModal } from "@/src/features/app/profile-details/components/DeleteProfileImageModal";

const ProfileDetailsScreen = () => {
  const profile = useProfileDetails();

  if (profile.isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface">
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={themeColors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />
      <View className="flex-row items-center border-b border-border bg-white px-4 py-4">
        <Pressable
          onPress={profile.handleBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={12}
          className="mr-4"
        >
          <Ionicons name="arrow-back" size={24} color={themeColors.text} />
        </Pressable>
        <Text className="font-semibold text-xl text-ink">My Profile</Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 36,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-4 items-center rounded-lg border border-border bg-white px-4 py-6">
          <View className="relative">
            {profile.imageUri ? (
              <Image
                source={{ uri: profile.imageUri }}
                className="h-24 w-24 rounded-full"
                resizeMode="cover"
              />
            ) : (
              <View className="h-24 w-24 items-center justify-center rounded-full bg-primary-50">
                <Text className="font-semibold text-3xl text-primary-500">
                  {profile.initials}
                </Text>
              </View>
            )}
            {!profile.pendingImage && (
              <Pressable
                onPress={profile.handleSelectProfileImage}
                disabled={profile.isUpdatingProfileImage}
                accessibilityRole="button"
                accessibilityLabel="Choose profile photo"
                className="absolute -bottom-1 -right-1 h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-primary-500"
              >
                <Ionicons
                  name="camera-outline"
                  size={19}
                  color={themeColors.white}
                />
              </Pressable>
            )}
          </View>
          <Text className="mt-4 font-semibold text-xl text-ink">
            {profile.fullName}
          </Text>
          <Text className="mt-1 font-sans text-sm text-muted">
            Your Palenque account
          </Text>

          {profile.pendingImage ? (
            <View className="mt-4 w-full">
              <Text className="text-center font-sans text-sm text-muted">
                Preview your new profile photo
              </Text>
              <View className="mt-3 flex-row justify-center gap-4">
                <Pressable
                  onPress={profile.cancelPendingImage}
                  disabled={profile.isUpdatingProfileImage}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel new photo"
                  className="h-12 w-12 items-center justify-center rounded-full border border-border bg-white"
                >
                  <Ionicons name="close" size={24} color={themeColors.muted} />
                </Pressable>
                <Pressable
                  onPress={profile.handleApproveImage}
                  disabled={profile.isUpdatingProfileImage}
                  accessibilityRole="button"
                  accessibilityLabel="Save new photo"
                  className="h-12 w-12 items-center justify-center rounded-full bg-primary-500"
                >
                  {profile.isUpdatingProfileImage ? (
                    <ActivityIndicator color={themeColors.white} />
                  ) : (
                    <Ionicons
                      name="checkmark"
                      size={25}
                      color={themeColors.white}
                    />
                  )}
                </Pressable>
              </View>
            </View>
          ) : (
            <View className="mt-4 flex-row gap-3">
              <Pressable
                onPress={profile.handleSelectProfileImage}
                disabled={profile.isUpdatingProfileImage}
                accessibilityRole="button"
                className="min-h-11 flex-row items-center rounded-lg border border-primary-500 px-4"
              >
                <Ionicons
                  name="image-outline"
                  size={18}
                  color={themeColors.primary}
                />
                <Text className="ml-2 font-medium text-primary-500">
                  Change photo
                </Text>
              </Pressable>
              {profile.hasProfileImage && (
                <Pressable
                  onPress={profile.showDeleteImage}
                  disabled={profile.isUpdatingProfileImage}
                  accessibilityRole="button"
                  className="min-h-11 flex-row items-center rounded-lg border border-border px-4"
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={themeColors.danger}
                  />
                  <Text className="ml-2 font-medium text-danger">Remove</Text>
                </Pressable>
              )}
            </View>
          )}
          {profile.imageError ? (
            <Text
              accessibilityRole="alert"
              className="mt-3 text-center font-sans text-sm text-danger"
            >
              {profile.imageError}
            </Text>
          ) : null}
        </View>

        {profile.profileSections.map((section) => (
          <View
            key={section.title}
            className="mb-4 overflow-hidden rounded-lg border border-border bg-white"
          >
            <Text className="border-b border-border px-4 py-4 font-semibold text-base text-ink">
              {section.title}
            </Text>
            {section.items.map((item, index) => (
              <View
                key={item.label}
                className={`flex-row items-center px-4 py-4 ${index < section.items.length - 1 ? "border-b border-border" : ""}`}
              >
                <View className="h-10 w-10 items-center justify-center rounded-lg bg-primary-50">
                  <Ionicons
                    name={item.icon}
                    size={20}
                    color={themeColors.primary}
                  />
                </View>
                <View className="ml-3 flex-1">
                  <Text className="font-sans text-sm text-muted">
                    {item.label}
                  </Text>
                  <Text className="mt-1 font-medium text-base text-ink">
                    {item.value}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>

      {/* Modals */}
      <ImageSourceBottomSheet
        visible={profile.imageSourceOpen}
        onClose={profile.closeImageSource}
        onSelect={profile.handleSelectImageSource}
      />
      <ProfileImageCropModal
        image={profile.cropInput}
        onCancel={profile.cancelCrop}
        onCrop={profile.handleCropImage}
      />
      <DeleteProfileImageModal
        visible={profile.deleteImageOpen}
        busy={profile.isUpdatingProfileImage}
        error={profile.imageError}
        onCancel={profile.closeDeleteImage}
        onDelete={profile.handleDeleteImage}
      />
    </SafeAreaView>
  );
};

export default ProfileDetailsScreen;
