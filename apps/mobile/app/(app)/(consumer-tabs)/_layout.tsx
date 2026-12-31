import { useSafeAreaInsets } from "react-native-safe-area-context";
import { themeColors } from "@/src/constants/theme";
import React from "react";
import { Tabs } from "expo-router";

import {
  Bell,
  Compass,
  House,
  ClipboardList,
  UserRound,
} from "lucide-react-native";
import { useAuth } from "@/src/hooks/useAuth";
import { useNotifications } from "@/src/providers/NotificationProvider";

export const unstable_settings = { anchor: "home/index" };

const ConsumerTabsLayout = () => {
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const notifications = useNotifications();
  const isLoggedIn = !!auth.session;
  const unseen = notifications.unseen.consumer;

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
        name="explore/index"
        options={{
          title: "Explore",
          href: isLoggedIn ? undefined : null,
          tabBarIcon: ({ color }) => (
            <Compass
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
        name="orders/index"
        options={{
          title: "Orders",
          href: isLoggedIn ? undefined : null,
          tabBarIcon: ({ color }) => (
            <ClipboardList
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
        name="notifications/index"
        options={{
          title: "Notifications",
          href: isLoggedIn ? undefined : null,
          tabBarBadge: unseen > 0 ? (unseen > 99 ? "99+" : unseen) : undefined,
          tabBarBadgeStyle: { backgroundColor: themeColors.danger },
          tabBarAccessibilityLabel: unseen > 0 ? `Notifications, ${unseen} new` : "Notifications",
          tabBarIcon: ({ color }) => (
            <Bell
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
        name="profile/index"
        options={{
          title: "Profile",
          href: isLoggedIn ? undefined : null,
          tabBarIcon: ({ color }) => (
            <UserRound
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

export default ConsumerTabsLayout;
