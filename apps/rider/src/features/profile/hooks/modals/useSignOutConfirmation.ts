import { useRef, useState } from "react";

import { signOutWithPushCleanup } from "@palenque/native-notifications";
import { supabase } from "@/src/config/supabaseClient";
import { useSnackbar } from "@/src/hooks/useSnackbar";
import { useDeliveryStateContext } from "@/src/providers/DeliveryProvider";

export default function useSignOutConfirmation(onClose: () => void) {
  const deliveries = useDeliveryStateContext();
  const snackbar = useSnackbar();
  const pending = useRef(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    if (pending.current) return;

    pending.current = true;
    setLoading(true);
    setError("");

    try {
      await deliveries.setAvailability(false);

      const result = await signOutWithPushCleanup(supabase, "rider");

      if (result.error) throw result.error;
      snackbar.showSnackbarOnEntry("You’ve signed out.", { route: "login" });
      onClose();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't sign out. Try again.",
      );
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }

  return { confirm, loading, error };
}
