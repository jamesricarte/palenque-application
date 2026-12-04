import { ActivityIndicator } from "react-native";
import React from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { themeColors } from "@/src/constants/theme";

import { useAuth } from "@/src/hooks/useAuth";
import { Redirect } from "expo-router";

const Index = () => {
  const auth = useAuth();

  if (auth.isLoading)
    return (
      <SafeAreaView className="items-center justify-center flex-1 bg-white">
        <ActivityIndicator size="large" color={themeColors.primary} />
      </SafeAreaView>
    );

  return <Redirect href="/(app)/(consumer-tabs)/home" />;
};

export default Index;
