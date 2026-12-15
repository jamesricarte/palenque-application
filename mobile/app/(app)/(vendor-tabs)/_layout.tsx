import { themeColors } from "@/src/constants/theme";
import React from "react";
import { Tabs } from "expo-router";

import { House, ShoppingBasket, Store } from "lucide-react-native";
import { useVendorTabs } from "@/src/features/app/vendor-tabs/useVendorTabs";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

export const unstable_settings = { anchor: "home/index" };

const VendorTabsLayout = () => {
  const insets = useSafeAreaInsets();
  const vendorTabs = useVendorTabs();

  if (vendorTabs.error) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white px-6">
        <View className="items-center">
          <Store size={40} color={themeColors.primary} />
          <Text className="mt-4 text-center text-lg font-semibold text-ink">
            Store unavailable
          </Text>
          <Text className="mt-2 text-center font-sans text-base text-muted">
            {vendorTabs.error}
          </Text>
          <Pressable
            onPress={vendorTabs.retry}
            className="mt-6 rounded-lg bg-primary-500 px-8 py-3"
          >
            <Text className="font-semibold text-base text-white">Retry</Text>
          </Pressable>
          <Pressable
            onPress={vendorTabs.handleSwitchToConsumer}
            className="mt-3 px-4 py-3"
          >
            <Text className="font-medium text-base text-primary-500">
              Switch to shopping
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (vendorTabs.loading || !vendorTabs.hasAccess) {
    return (
      <SafeAreaView className="items-center justify-center flex-1 bg-white">
        <ActivityIndicator size="large" color={themeColors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: themeColors.primary,
        tabBarInactiveTintColor: themeColors.muted,
        tabBarStyle: {
          backgroundColor: themeColors.white,
          borderTopWidth: 1,
          borderTopColor: themeColors.border,
          borderRadius: 0,
          elevation: 0,
          shadowOpacity: 0,
          paddingTop: 9,
          paddingBottom: Math.max(insets.bottom, 14),
          height: 64 + Math.max(insets.bottom, 14),
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontFamily: "Poppins-Medium",
          fontWeight: "400",
          marginTop: 3,
          marginHorizontal: -5,
        },
      }}
    >
      <Tabs.Screen
        name="home/index"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => (
            <House
              size={24}
              strokeWidth={1.5}
              color={
                typeof color === "number" ? undefined : (color ?? undefined)
              }
            />
          ),
        }}
      />
      <Tabs.Screen
        name="products/index"
        options={{
          title: "My Products",
          tabBarIcon: ({ color }) => (
            <ShoppingBasket
              size={24}
              strokeWidth={1.5}
              color={
                typeof color === "number" ? undefined : (color ?? undefined)
              }
            />
          ),
        }}
      />
      <Tabs.Screen
        name="store/index"
        options={{
          title: "My Store",
          tabBarIcon: ({ color }) => (
            <Store
              size={24}
              strokeWidth={1.5}
              color={
                typeof color === "number" ? undefined : (color ?? undefined)
              }
            />
          ),
        }}
      />
    </Tabs>
  );
};

export default VendorTabsLayout;
