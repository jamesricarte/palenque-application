import "@/global.css";
import React from "react";
import { useFonts } from "expo-font";
import { ActivityIndicator, View } from "react-native";
import { themeColors } from "@/src/constants/theme";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { SnackbarProvider } from "@/src/providers/SnackbarProvider";
import { MarketplaceRealtimeProvider } from "@/src/providers/MarketplaceRealtimeProvider";
import { NotificationProvider } from "@/src/providers/NotificationProvider";
import { AuthProvider } from "@/src/providers/AuthProvider";
import { ServerStateProvider } from "@/src/providers/ServerStateProvider";
import { SelectedDeliveryAddressProvider } from "@/src/providers/SelectedDeliveryAddressProvider";

import { prettyLog } from "@palenque/shared-utils";

global.prettyLog = prettyLog;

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
      <SnackbarProvider>
        <AuthProvider>
          <ServerStateProvider>
            <MarketplaceRealtimeProvider>
              <NotificationProvider>
                <SelectedDeliveryAddressProvider>
                  <StatusBar style="dark" />
                  <Stack screenOptions={{ headerShown: false }} />
                </SelectedDeliveryAddressProvider>
              </NotificationProvider>
            </MarketplaceRealtimeProvider>
          </ServerStateProvider>
        </AuthProvider>
      </SnackbarProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
