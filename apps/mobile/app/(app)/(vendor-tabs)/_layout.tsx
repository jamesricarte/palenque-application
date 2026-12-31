import { themeColors } from "@/src/constants/theme";
import React from "react";
import { Tabs } from "expo-router";

import { Bell, House, ShoppingBasket, Store } from "lucide-react-native";
import { useVendorTabs } from "@/src/features/app/vendor-tabs/useVendorTabs";
import { VendorAccessError } from "@/src/features/app/vendor-tabs/components/VendorAccessError";
import { VendorPermission } from "@/src/features/app/vendor-tabs/components/VendorPermission";
import { useNotifications } from "@/src/providers/NotificationProvider";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { ActivityIndicator } from "react-native";

export const unstable_settings = { anchor: "home/index" };

const VendorTabsLayout = () => {
  const insets = useSafeAreaInsets();
  const vendorTabs = useVendorTabs();
  const notifications = useNotifications();
  const unseen = notifications.unseen.vendor;

  if (vendorTabs.error) {
    return (
      <VendorAccessError
        message={vendorTabs.error}
        onRetry={vendorTabs.retry}
        onReturn={vendorTabs.handleSwitchToConsumer}
      />
    );
  }

  if (vendorTabs.loading) {
    return (
      <SafeAreaView className="items-center justify-center flex-1 bg-white">
        <ActivityIndicator size="large" color={themeColors.primary} />
      </SafeAreaView>
    );
  }

  if (!vendorTabs.hasAccess) {
    return <VendorPermission onReturn={vendorTabs.handleSwitchToConsumer} />;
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
        name="notifications/index"
        options={{
          title: "Notifications",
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
