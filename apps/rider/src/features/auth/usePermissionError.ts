import { useCallback, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";

import { signOutWithPushCleanup } from "@palenque/native-notifications";
import { supabase } from "@/src/config/supabaseClient";
import useAuth from "@/src/hooks/useAuth";

export default function usePermissionError() {
  const router = useRouter();
  const auth = useAuth();
  const refreshProfile = auth.refreshProfile;
  const signingOut = useRef(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checkingAccess, setCheckingAccess] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      void refreshProfile().finally(() => {
        if (active) setCheckingAccess(false);
      });

      return () => {
        active = false;
        setCheckingAccess(true);
      };
    }, [refreshProfile]),
  );

  async function switchAccount() {
    if (signingOut.current) return;

    signingOut.current = true;
    setLoading(true);
    setError("");

    try {
      const result = await signOutWithPushCleanup(supabase, "rider", { scope: "local" });

      if (result.error) throw result.error;
      router.replace("/login");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't sign out. Try again.",
      );
    } finally {
      signingOut.current = false;
      setLoading(false);
    }
  }

  return {
    checkingAccess,
    error,
    loading,
    switchAccount,
  };
}
