import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, Tabs } from "expo-router";
import { ClipboardList, House, UserRound } from "lucide-react-native";

import { themeColors } from "@palenque/design-tokens";

import useAuth from "@/src/hooks/useAuth";

const RiderTabsLayout = () => {
  const auth = useAuth();
  const insets = useSafeAreaInsets();

  if (auth.loading) return null;

  if (auth.profileError && !auth.enrolled) return <Redirect href="/" />;

  if (!auth.session || !auth.enrolled) return <Redirect href="/login" />;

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
            <House size={24} strokeWidth={1.5} color={color} />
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
