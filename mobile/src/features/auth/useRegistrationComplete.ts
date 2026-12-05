import { useRouter } from "expo-router";
import {
  CONSUMER_HOME_ROUTE,
  hasCompleteProfile,
} from "@/src/features/auth/phoneAuth";
import { useAuth } from "@/src/hooks/useAuth";

export function useRegistrationComplete() {
  const router = useRouter();
  const auth = useAuth();

  function handleContinue() {
    if (router.canDismiss()) router.dismissAll();
    router.replace(CONSUMER_HOME_ROUTE);
  }

  return {
    canAccess: Boolean(auth.session && hasCompleteProfile(auth.user)),
    isLoadingProfile: auth.isLoading,
    handleContinue,
  };
}
