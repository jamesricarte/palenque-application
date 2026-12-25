import { useCallback, useLayoutEffect, useState } from "react";
import { useFocusEffect, type Href } from "expo-router";
import {
  CONSUMER_HOME_ROUTE,
  getVerifiedPhone,
  hasCompleteProfile,
} from "@/src/features/auth/phoneAuth";
import { hasSocialIdentity } from "@/src/features/auth/socialAccount";
import { consumeReturningSocialSignIn } from "@/src/features/auth/socialOAuth";
import { useResetAuthStack } from "@/src/features/auth/useResetAuthStack";
import { useAuth } from "@/src/hooks/useAuth";
import { useSnackbar } from "@/src/hooks/useSnackbar";

export function useAuthEntry() {
  const auth = useAuth();
  const resetAuthStack = useResetAuthStack();
  const snackbar = useSnackbar();

  const [retrying, setRetrying] = useState(false);

  const needsProfile = Boolean(auth.session && !hasCompleteProfile(auth.user));
  const profileError = auth.session ? auth.profileError : "";
  const isAdmin = auth.roles?.includes("admin") ?? false;
  const verifiedPhone = getVerifiedPhone(auth.session?.user);
  const accessToken = auth.session?.access_token;
  const requiresPhoneEnrollment =
    auth.requiresPhoneVerification && !verifiedPhone;
  const permissionDenied = Boolean(
    auth.session &&
    (isAdmin ||
      (!requiresPhoneEnrollment && !auth.roles?.includes("consumer"))),
  );
  const resetToCompleteProfile = Boolean(
    needsProfile &&
    !profileError &&
    !permissionDenied &&
    (requiresPhoneEnrollment ||
      (verifiedPhone && hasSocialIdentity(auth.session?.user))),
  );
  const destination: Href = auth.requiresSignIn
    ? "/(auth)/login"
    : !needsProfile
      ? CONSUMER_HOME_ROUTE
      : verifiedPhone || requiresPhoneEnrollment
        ? "/(auth)/complete-profile"
        : "/(auth)/login";

  useFocusEffect(
    useCallback(() => {
      if (!auth.isLoading && resetToCompleteProfile) resetAuthStack();
    }, [auth.isLoading, resetAuthStack, resetToCompleteProfile]),
  );

  useLayoutEffect(() => {
    if (
      auth.isLoading ||
      profileError ||
      permissionDenied ||
      !consumeReturningSocialSignIn(accessToken)
    )
      return;

    if (!needsProfile) {
      snackbar.showSnackbarOnConsumerEntry(
        "You’re logged in! Let’s find something fresh.",
      );
    }
  }, [
    accessToken,
    auth.isLoading,
    needsProfile,
    permissionDenied,
    profileError,
    snackbar,
  ]);

  async function retry() {
    if (retrying) return;

    setRetrying(true);

    await auth.fetchUserData(auth.session).catch(() => {});
    setRetrying(false);
  }

  return {
    destination,
    profileError,
    permissionDenied,
    loading: retrying || auth.isLoading || resetToCompleteProfile,
    retry,
    logout: auth.logout,
  };
}
