import "@/global.css";
import React from "react";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { themeColors } from "@palenque/design-tokens";
import { prettyLog } from "@palenque/shared-utils";
import { DeliveryProvider } from "@/src/providers/DeliveryProvider";
import { NotificationProvider } from "@/src/providers/NotificationProvider";
import { AuthProvider } from "@/src/providers/AuthProvider";
import { ServerStateProvider } from "@/src/providers/ServerStateProvider";
import { SnackbarProvider } from "@/src/providers/SnackbarProvider";
import useAuth from "@/src/hooks/useAuth";

globalThis.prettyLog = prettyLog;

const RiderStack = () => {
  const auth = useAuth();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Protected
        guard={Boolean(
          auth.session && auth.enrolled && auth.hasRiderRole && !auth.isAdmin,
        )}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="deliveries/[id]" />
      </Stack.Protected>
    </Stack>
  );
};

const RootLayout = () => {
  const [fontsLoaded, fontError] = useFonts({
    "Poppins-Regular": require("@/src/assets/fonts/Poppins-Regular.ttf"),
    "Poppins-Medium": require("@/src/assets/fonts/Poppins-Medium.ttf"),
    "Poppins-SemiBold": require("@/src/assets/fonts/Poppins-SemiBold.ttf"),
    "Poppins-Bold": require("@/src/assets/fonts/Poppins-Bold.ttf"),
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator color={themeColors.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <ServerStateProvider>
            <SnackbarProvider>
              <DeliveryProvider>
                <NotificationProvider>
                  <StatusBar style="dark" />
                  <RiderStack />
                </NotificationProvider>
              </DeliveryProvider>
            </SnackbarProvider>
          </ServerStateProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
