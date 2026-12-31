import { Ionicons } from "@expo/vector-icons";
import { ChevronRight, CircleCheck, MapPin, Store } from "lucide-react-native";
import { themeColors } from "@/src/constants/theme";
import React from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useProfile } from "@/src/features/app/consumer-tabs/profile/useProfile";

import { useBasketCount } from "@/src/hooks/useBasketCount";
import ProfileLoadingSkeleton from "@/src/features/app/consumer-tabs/profile/components/ProfileLoadingSkeleton";
import { LogoutConfirmationModal } from "@/src/features/app/consumer-tabs/profile/components/LogoutConfirmationModal";
import { PushSettings } from "@/src/features/app/notifications/components/PushSettings";

const ProfileScreen = () => {
  const profile = useProfile();
  const basket = useBasketCount();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <StatusBar style="dark" />

      <ScrollView
        className="flex-1"
        contentContainerClassName="pt-3 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-4">
          {/* Top Bar */}
          <View className="flex-row items-center justify-between">
            <Text className="text-2xl font-bold text-brandBlack-500">
              My Account
            </Text>

            <Pressable
              onPress={profile.onPressBasket}
              className="relative items-center justify-center w-10 h-10"
              hitSlop={10}
            >
              <Ionicons name="bag-outline" size={26} color={themeColors.text} />

              {basket.basketCount > 0 && (
                <View className="absolute right-0 items-center justify-center min-w-4 h-4 px-1 rounded-full top-1 bg-danger">
                  <Text className="text-[10px] font-medium text-white">
                    {basket.basketCount > 99 ? "99+" : basket.basketCount}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>

          {profile.loading ? (
            <ProfileLoadingSkeleton />
          ) : (
            <>
              {/* Profile Card */}
              <Pressable
                onPress={profile.onPressViewProfile}
                className="mt-6 bg-white border rounded-lg border-white-600"
              >
                <View className="flex-row items-center justify-between py-4 pl-4 pr-2">
                  <View>
                    <Text className="text-lg font-semibold text-brandBlack-500">
                      {profile.userName}
                    </Text>
                    <Text className="font-sans mt-1 text-base text-white-700">
                      View profile
                    </Text>
                  </View>

                  <ChevronRight size={24} color={themeColors.muted} />
                </View>
              </Pressable>

              {/* Quick Actions */}
              <View className="mt-4 overflow-hidden bg-white border rounded-lg border-white-600">
                <View className="px-4 py-3 border-b border-white-600 bg-white">
                  <Text className="text-base font-semibold text-brandBlack-500">
                    Quick Actions
                  </Text>
                </View>

                {/* My Address */}
                <Pressable
                  onPress={profile.onPressMyAddress}
                  className="py-4 pl-4 pr-2"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-3">
                      <View className="items-center justify-center w-10 h-10 rounded-full bg-primary-50">
                        <MapPin size={24} color={themeColors.primary} />
                      </View>

                      <View>
                        <Text className="text-base font-semibold text-brandBlack-500">
                          My Address
                        </Text>
                        <Text className="font-sans mt-1 text-base text-white-700">
                          Show saved address
                        </Text>
                      </View>
                    </View>

                    <ChevronRight size={24} color={themeColors.muted} />
                  </View>
                </Pressable>

                <View className="h-[1px] bg-surface" />

                {/* Become a Vendor */}
                {profile.hasApprovedVendorApplication ? (
                  <Pressable
                    onPress={profile.onPressVendorDashboard}
                    className="py-4 pl-4 pr-2"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-3">
                        <View className="items-center justify-center w-10 h-10 rounded-full bg-primary-50">
                          <Store size={24} color={themeColors.primary} />
                        </View>

                        <View>
                          <Text className="text-base font-semibold text-brandBlack-500">
                            Vendor Dashboard
                          </Text>
                          <Text className="font-sans mt-1 text-base text-white-700">
                            Manage your vendor account
                          </Text>
                        </View>
                      </View>

                      <ChevronRight size={24} color={themeColors.muted} />
                    </View>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={profile.onPressBecomeVendor}
                    className="py-4 pl-4 pr-2"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-3">
                        <View className="items-center justify-center w-10 h-10 rounded-full bg-primary-50">
                          <CircleCheck size={24} color={themeColors.primary} />
                        </View>

                        <View>
                          <Text className="text-base font-semibold text-brandBlack-500">
                            Became a Vendor
                          </Text>
                          <Text className="font-sans mt-1 text-base text-white-700">
                            Apply as partnered vendor
                          </Text>
                        </View>
                      </View>

                      <ChevronRight size={24} color={themeColors.muted} />
                    </View>
                  </Pressable>
                )}
              </View>

              <PushSettings />

              {/* Logout Button */}
              <Pressable
                onPress={profile.openLogoutConfirmation}
                disabled={profile.loggingOut}
                accessibilityRole="button"
                accessibilityLabel="Logout"
                accessibilityState={{
                  disabled: profile.loggingOut,
                  busy: profile.loggingOut,
                }}
                className="min-h-14 items-center justify-center py-4 mt-6 border rounded-lg border-primary-500"
              >
                {profile.loggingOut ? (
                  <ActivityIndicator color={themeColors.primary} />
                ) : (
                  <Text className="text-base font-semibold text-primary-500">
                    Logout
                  </Text>
                )}
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>

      {/* Modals */}
      {profile.logoutConfirmationOpen ? (
        <LogoutConfirmationModal
          onClose={profile.closeLogoutConfirmation}
          onConfirm={profile.onPressLogout}
        />
      ) : null}
    </SafeAreaView>
  );
};

export default ProfileScreen;
