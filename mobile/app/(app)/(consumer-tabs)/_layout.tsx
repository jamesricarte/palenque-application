import { useSafeAreaInsets } from "react-native-safe-area-context";
import { themeColors } from "@/src/constants/theme";
import React from "react";
import { Tabs } from "expo-router";

import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/src/hooks/useAuth";

export const unstable_settings = { anchor: "home/index" };

const ConsumerTabsLayout = () => {
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const isLoggedIn = !!auth.session;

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
          display: !auth.isLoading && !isLoggedIn ? "none" : "flex",
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: "Poppins-Medium",
          fontWeight: "400",
          marginTop: 3,
        },
      }}
    >
      <Tabs.Screen
        name="home/index"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="home-outline"
              size={24}
              color={
                typeof color === "number" ? undefined : (color ?? undefined)
              }
            />
          ),
        }}
      />
      <Tabs.Screen
        name="orders/index"
        options={{
          title: "My Orders",
          href: isLoggedIn ? undefined : null,
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="cube-outline"
              size={24}
              color={
                typeof color === "number" ? undefined : (color ?? undefined)
              }
            />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications/index"
        options={{
          title: "Notifications",
          href: isLoggedIn ? undefined : null,
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="notifications-outline"
              size={24}
              color={
                typeof color === "number" ? undefined : (color ?? undefined)
              }
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile/index"
        options={{
          title: "Profile",
          href: isLoggedIn ? undefined : null,
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="person-outline"
              size={24}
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

export default ConsumerTabsLayout;
