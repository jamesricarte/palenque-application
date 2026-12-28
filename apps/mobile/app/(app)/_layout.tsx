import React from "react";
import { Redirect, Stack } from "expo-router";
import { useAppAccess } from "@/src/features/app/useAppAccess";
import { AuthScreenLoading } from "@/src/features/auth/components/AuthScreenLoading";

const AppLayout = () => {
  const access = useAppAccess();

  if (access.loading) return <AuthScreenLoading />;
  if (access.requiresSignIn) return <Redirect href="/(auth)/login" />;
  if (access.returnToEntry) return <Redirect href="/" />;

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
