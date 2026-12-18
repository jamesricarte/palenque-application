import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Tabs } from "expo-router";
import {
  ClipboardList,
  LayoutDashboard,
  UserRound,
  WalletCards,
} from "lucide-react-native";

import { themeColors } from "@palenque/design-tokens";

const RiderTabsLayout = () => {
  const insets = useSafeAreaInsets();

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
        name="dashboard/index"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => (
            <LayoutDashboard size={24} strokeWidth={1.5} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="deliveries/index"
        options={{
          title: "Deliveries",
          tabBarIcon: ({ color }) => (
            <ClipboardList size={24} strokeWidth={1.5} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="earnings/index"
        options={{
          title: "Earnings",
          tabBarIcon: ({ color }) => (
            <WalletCards size={24} strokeWidth={1.5} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile/index"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => (
            <UserRound size={24} strokeWidth={1.5} color={color} />
          ),
        }}
      />
    </Tabs>
  );
};

export default RiderTabsLayout;
