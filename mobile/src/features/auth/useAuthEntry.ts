import { useCallback, useState } from "react";
import { useFocusEffect, type Href } from "expo-router";
import {
  CONSUMER_HOME_ROUTE,
  getVerifiedPhone,
  hasCompleteProfile,
} from "@/src/features/auth/phoneAuth";
import { useResetAuthStack } from "@/src/features/auth/useResetAuthStack";
import { useAuth } from "@/src/hooks/useAuth";

export function useAuthEntry() {
  const auth = useAuth();
  const resetAuthStack = useResetAuthStack();

  const [retrying, setRetrying] = useState(false);

  const needsProfile = Boolean(auth.session && !hasCompleteProfile(auth.user));
  const profileError = needsProfile ? auth.profileError : "";
  const verifiedPhone = getVerifiedPhone(auth.session?.user);
  let destination: Href = CONSUMER_HOME_ROUTE;

  if (auth.requiresPhoneVerification && verifiedPhone) {
    destination = {
      pathname: "/(auth)/verify-number",
      params: { social: "login" },
    };
  } else if (needsProfile) {
    destination =
      verifiedPhone || auth.requiresPhoneVerification
        ? "/(auth)/complete-profile"
        : "/(auth)/login";
  }

  useFocusEffect(
    useCallback(() => {
      if (auth.isLoading || !auth.requiresPhoneVerification) return;

      if (verifiedPhone) {
        resetAuthStack("(auth)/verify-number", { social: "login" });
      } else {
        resetAuthStack("(auth)/complete-profile");
      }
    }, [
      auth.isLoading,
      auth.requiresPhoneVerification,
      resetAuthStack,
      verifiedPhone,
    ]),
  );

  async function retry() {
    if (retrying) return;

    setRetrying(true);

    await auth.fetchUserData(auth.session).catch(() => {});
    setRetrying(false);
  }

  return {
    destination,
    profileError,
    loading: retrying || auth.isLoading || auth.requiresPhoneVerification,
    retry,
    logout: auth.logout,
  };
}
