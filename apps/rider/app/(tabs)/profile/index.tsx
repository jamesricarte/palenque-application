import {
  BadgeCheck,
  Bike,
  CircleHelp,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react-native";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { DeleteProfileImageModal } from "@/src/features/profile/components/DeleteProfileImageModal";
import { ImageSourceBottomSheet } from "@/src/features/profile/components/ImageSourceBottomSheet";
import { ProfileImageCropModal } from "@/src/features/profile/components/ProfileImageCropModal";
import { ProfilePhoto } from "@/src/features/profile/components/ProfilePhoto";
import { PushSettings } from "@/src/features/profile/components/PushSettings";
import SignOutConfirmationModal from "@/src/features/profile/components/SignOutConfirmationModal";
import useProfile from "@/src/features/profile/useProfile";
import { themeColors } from "@palenque/design-tokens";

const ProfileScreen = () => {
  const profile = useProfile();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 pb-8"
      >
        <View className="pb-5 pt-6">
          <Text className="text-2xl font-bold text-brandBlack-500">
            Profile
          </Text>
          <Text className="mt-1 font-sans text-sm text-white-700">
            Your rider details and vehicle.
          </Text>
        </View>

        <View className="items-center rounded-xl border border-white-600 bg-white p-5">
          <ProfilePhoto
            initials={profile.rider.initials}
            photo={profile.photo}
          />
          <Text className="mt-3 text-lg font-semibold text-brandBlack-500">
            {profile.rider.firstName} {profile.rider.lastName}
          </Text>
          <View className="mt-1 flex-row items-center gap-1">
            <BadgeCheck size={15} color={themeColors.secondary} />
            <Text className="font-sans text-xs text-secondary-600">
              Rider account
            </Text>
          </View>
          <Text className="mt-3 font-sans text-xs text-white-700">
            Rider ID {profile.rider.id.toUpperCase()}
          </Text>
        </View>

        <Text className="mb-3 mt-6 text-base font-semibold text-brandBlack-500">
          Contact information
        </Text>
        <View className="rounded-xl border border-white-600 bg-white">
          <View className="flex-row items-center gap-3 p-4">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-50">
              <Phone size={17} color={themeColors.primary} />
            </View>
            <View>
              <Text className="font-sans text-xs text-white-700">
                Mobile number
              </Text>
              <Text className="mt-0.5 text-sm font-medium text-brandBlack-500">
                {profile.rider.phoneNumber}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center gap-3 border-t border-white-600 p-4">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-secondary-50">
              <MapPin size={17} color={themeColors.secondary} />
            </View>
            <View>
              <Text className="font-sans text-xs text-white-700">
                Service area
              </Text>
              <Text className="mt-0.5 text-sm font-medium text-brandBlack-500">
                {profile.rider.serviceArea}
              </Text>
            </View>
          </View>
        </View>

        <Text className="mb-3 mt-6 text-base font-semibold text-brandBlack-500">
          Vehicle
        </Text>
        <View className="flex-row items-center gap-3 rounded-xl border border-white-600 bg-white p-4">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-surface">
            <Bike size={19} color={themeColors.text} />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-medium text-brandBlack-500">
              {profile.rider.vehicle}
            </Text>
            <Text className="mt-0.5 font-sans text-xs text-white-700">
              Plate number {profile.rider.plateNumber}
            </Text>
          </View>
          <ShieldCheck size={18} color={themeColors.secondary} />
        </View>

        <View className="mt-5 flex-row items-center gap-3 rounded-xl bg-secondary-50 p-4">
          <CircleHelp size={19} color={themeColors.secondary} />
          <View className="flex-1">
            <Text className="text-sm font-semibold text-brandBlack-500">
              Need a hand?
            </Text>
            <Text className="mt-0.5 font-sans text-xs text-white-700">
              Rider support is here to help with your deliveries.
            </Text>
          </View>
        </View>
        <View className="mt-5 flex-row items-center justify-between rounded-lg border border-white-600 bg-white p-4">
          <Text className="font-medium text-brandBlack-500">
            Available for deliveries
          </Text>
          <Switch
            value={profile.isOnline}
            onValueChange={profile.setAvailability}
          />
        </View>
        <PushSettings />
        <Pressable
          accessibilityRole="button"
          disabled={profile.photo.busy}
          onPress={profile.openSignOut}
          className="mt-4 items-center rounded-lg border border-white-600 bg-white p-4"
        >
          <Text className="font-medium text-primary-500">Sign out</Text>
        </Pressable>
      </ScrollView>

      {/* Modals */}
      <ImageSourceBottomSheet
        visible={profile.photo.sourceOpen}
        onClose={profile.photo.closeSource}
        onSelect={profile.photo.selectSource}
      />
      <ProfileImageCropModal
        image={profile.photo.cropInput}
        onCancel={profile.photo.cancelCrop}
        onCrop={profile.photo.acceptCrop}
      />
      <DeleteProfileImageModal
        visible={profile.photo.removeOpen}
        busy={profile.photo.busy}
        error={profile.photo.error}
        onCancel={profile.photo.closeRemove}
        onDelete={profile.photo.removePhoto}
      />
      {profile.showSignOut ? (
        <SignOutConfirmationModal onClose={profile.closeSignOut} />
      ) : null}
    </SafeAreaView>
  );
};

export default ProfileScreen;
