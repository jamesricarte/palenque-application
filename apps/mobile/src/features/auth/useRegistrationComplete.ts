import { useLocalSearchParams, useRouter } from "expo-router";
import {
  CONSUMER_HOME_ROUTE,
  hasCompleteProfile,
} from "@/src/features/auth/phoneAuth";
import { useSnackbar } from "@/src/hooks/useSnackbar";
import { useAuth } from "@/src/hooks/useAuth";

export function useRegistrationComplete() {
  const router = useRouter();
  const params = useLocalSearchParams<{ roleEnrollment?: string }>();
  const snackbar = useSnackbar();
  const auth = useAuth();

  function handleContinue() {
    if (params.roleEnrollment === "consumer") {
      snackbar.showSnackbarOnConsumerEntry("You’re registered as a consumer.");
    }
    if (router.canDismiss()) router.dismissAll();
    router.replace(CONSUMER_HOME_ROUTE);
  }

  return {
    canAccess: Boolean(
      auth.session &&
      !auth.roles?.includes("admin") &&
      auth.roles?.includes("consumer") &&
      hasCompleteProfile(auth.user),
    ),
    isLoadingProfile: auth.isLoading,
    handleContinue,
  };
}
