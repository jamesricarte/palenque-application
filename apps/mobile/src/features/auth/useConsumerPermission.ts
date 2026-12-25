import { useRef, useState } from "react";
import { useRouter } from "expo-router";
import { registerConsumerRole } from "@/src/features/auth/registerConsumerRole";
import {
  CONSUMER_HOME_ROUTE,
  hasCompleteProfile,
} from "@/src/features/auth/phoneAuth";
import { useResetAuthStack } from "@/src/features/auth/useResetAuthStack";
import { useSnackbar } from "@/src/hooks/useSnackbar";
import { useAuth } from "@/src/hooks/useAuth";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export function useConsumerPermission() {
  const auth = useAuth();
  const router = useRouter();
  const snackbar = useSnackbar();
  const resetAuthStack = useResetAuthStack();
  const submitting = useRef(false);

  const [pending, setPending] = useState<"register" | "logout" | null>(null);
  const [error, setError] = useState("");

  const isAdmin = auth.roles?.includes("admin") ?? false;

  const register = async () => {
    if (submitting.current || !auth.session || isAdmin) return;

    if (!hasCompleteProfile(auth.user)) {
      if (!resetAuthStack("consumer")) {
        router.replace({
          pathname: "/(auth)/complete-profile",
          params: { roleEnrollment: "consumer" },
        });
      }
      return;
    }

    submitting.current = true;
    setPending("register");
    setError("");

    try {
      await registerConsumerRole();

      const registeredProfile = await auth.fetchUserData(auth.session);
      if (!hasCompleteProfile(registeredProfile)) {
        throw new Error("Couldn't load your registered profile. Try again.");
      }

      snackbar.showSnackbarOnConsumerEntry("You’re registered as a consumer.");
      if (router.canDismiss()) router.dismissAll();
      router.replace(CONSUMER_HOME_ROUTE);
    } catch (failure: unknown) {
      setError(
        getErrorMessage(failure, "Couldn't register this account. Try again."),
      );
    } finally {
      submitting.current = false;
      setPending(null);
    }
  };

  const switchAccount = async () => {
    if (submitting.current) return;

    submitting.current = true;
    setPending("logout");
    setError("");

    try {
      await auth.logout("/(auth)/login");
    } catch (failure: unknown) {
      setError(getErrorMessage(failure, "Couldn't sign out. Try again."));
    } finally {
      submitting.current = false;
      setPending(null);
    }
  };

  return { isAdmin, pending, error, register, switchAccount };
}
