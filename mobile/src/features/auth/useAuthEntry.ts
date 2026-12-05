import { useState } from "react";
import type { Href } from "expo-router";
import {
  CONSUMER_HOME_ROUTE,
  getVerifiedPhone,
  hasCompleteProfile,
} from "@/src/features/auth/phoneAuth";
import { useAuth } from "@/src/hooks/useAuth";

export function useAuthEntry() {
  const auth = useAuth();

  const [retrying, setRetrying] = useState(false);

  const needsProfile = Boolean(auth.session && !hasCompleteProfile(auth.user));
  const profileError = needsProfile ? auth.profileError : "";
  const destination: Href = !needsProfile
    ? CONSUMER_HOME_ROUTE
    : getVerifiedPhone(auth.session?.user)
      ? "/(auth)/complete-profile"
      : "/(auth)/login";

  async function retry() {
    if (retrying) return;

    setRetrying(true);

    await auth.fetchUserData(auth.session).catch(() => {});
    setRetrying(false);
  }

  return {
    destination,
    profileError,
    loading: retrying || auth.isLoading,
    retry,
    logout: auth.logout,
  };
}
