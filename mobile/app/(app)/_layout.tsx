import React from "react";
import { Redirect, Stack } from "expo-router";
import { AuthScreenLoading } from "@/src/features/auth/components/AuthScreenLoading";
import { useAuth } from "@/src/hooks/useAuth";

const AppLayout = () => {
  const auth = useAuth();

  if (auth.isLoading && !auth.user) return <AuthScreenLoading />;
  if (auth.requiresPhoneVerification) return <Redirect href="/" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="search/index"
        options={{
          presentation: "card",
          animation: "fade_from_bottom",
          animationDuration: 300,
        }}
      />
    </Stack>
  );
};

export default AppLayout;
