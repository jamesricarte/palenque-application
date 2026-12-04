import { themeColors } from "@/src/constants/theme";
import React from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useProfile } from "@/src/features/app/consumer-tabs/profile/useProfile";

import { Ionicons } from "@expo/vector-icons";
import { useCartCount } from "@/src/hooks/useCartCount";
import ProfileLoadingSkeleton from "@/src/features/app/consumer-tabs/profile/components/ProfileLoadingSkeleton";

const ProfileScreen = () => {
  const {
    userName,
    hasApprovedVendorApplication,
    loading,
    onPressCart,
    onPressViewProfile,
    onPressMyAddress,
    onPressBecomeVendor,
    onPressVendorDashboard,
    onPressLogout,
  } = useProfile();

  const { cartCount } = useCartCount();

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
              onPress={onPressCart}
              className="relative items-center justify-center w-10 h-10"
              hitSlop={10}
            >
              <Ionicons name="bag-outline" size={26} color={themeColors.text} />

              {cartCount > 0 && (
                <View className="absolute items-center justify-center min-w-[20px] h-5 px-1 rounded-full -top-1 -right-1 bg-primary-500">
                  <Text className="text-[11px] font-semibold text-white">
                    {cartCount > 99 ? "99+" : cartCount}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>

          {loading ? (
            <ProfileLoadingSkeleton />
          ) : (
            <>
              {/* Profile Card */}
              <Pressable
                onPress={onPressViewProfile}
                className="mt-6 bg-white border rounded-lg border-white-600"
              >
                <View className="flex-row items-center justify-between py-4 pl-4 pr-2">
                  <View>
                    <Text className="text-lg font-semibold text-brandBlack-500">
                      {userName}
                    </Text>
                    <Text className="font-sans mt-1 text-base text-white-700">
                      View profile
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={24}
                    color={themeColors.muted}
                  />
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
                  onPress={onPressMyAddress}
                  className="py-4 pl-4 pr-2"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-3">
                      <View className="items-center justify-center w-10 h-10 rounded-full bg-primary-50">
                        <Ionicons
                          name="location-outline"
                          size={24}
                          color={themeColors.primary}
                        />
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

                    <Ionicons
                      name="chevron-forward"
                      size={24}
                      color={themeColors.muted}
                    />
                  </View>
                </Pressable>

                <View className="h-[1px] bg-surface" />

                {/* Become a Vendor */}
                {hasApprovedVendorApplication ? (
                  <Pressable
                    onPress={onPressVendorDashboard}
                    className="py-4 pl-4 pr-2"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-3">
                        <View className="items-center justify-center w-10 h-10 rounded-full bg-primary-50">
                          <Ionicons
                            name="storefront-outline"
                            size={24}
                            color={themeColors.primary}
                          />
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

                      <Ionicons
                        name="chevron-forward"
                        size={24}
                        color={themeColors.muted}
                      />
                    </View>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={onPressBecomeVendor}
                    className="py-4 pl-4 pr-2"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-3">
                        <View className="items-center justify-center w-10 h-10 rounded-full bg-primary-50">
                          <Ionicons
                            name="checkmark-circle-outline"
                            size={24}
                            color={themeColors.primary}
                          />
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

                      <Ionicons
                        name="chevron-forward"
                        size={24}
                        color={themeColors.muted}
                      />
                    </View>
                  </Pressable>
                )}
              </View>

              {/* Logout Button */}
              <Pressable
                onPress={onPressLogout}
                className="items-center justify-center py-4 mt-6 border rounded-lg border-primary-500"
              >
                <Text className="text-base font-semibold text-primary-500">
                  Logout
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ProfileScreen;
