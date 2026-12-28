import { useEffect, useState } from "react";

import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";

type VendorAccessFailure = {
  requestKey: string;
  error?: string;
};

export function useVendorAccess() {
  const auth = useAuth();
  const userId = auth.session?.user.id;

  const [failure, setFailure] = useState<VendorAccessFailure>();
  const [attempt, setAttempt] = useState(0);

  const hasVendorRole =
    auth.roles?.includes("vendor") && !auth.roles.includes("admin");
  const hasAccess = Boolean(
    userId &&
      hasVendorRole &&
      auth.vendorData?.vendor_status === "approved",
  );
  const requestKey =
    !auth.isLoading && userId && hasVendorRole && !hasAccess
      ? `${userId}:${attempt}`
      : undefined;
  const currentFailure =
    failure?.requestKey === requestKey ? failure : undefined;
  const loading = auth.isLoading || Boolean(requestKey && !currentFailure);

  useEffect(() => {
    if (!userId || !requestKey) {
      setFailure(undefined);
      return;
    }

    let active = true;

    const checkAccess = async () => {
      try {
        const response = await supabase
          .from("vendors")
          .select("id, description, vendor_status, market_id")
          .eq("user_id", userId)
          .eq("vendor_status", "approved")
          .maybeSingle();

        if (!active) return;
        if (response.error) throw new Error(response.error.message);

        const store = response.data;

        if (!store) {
          setFailure({ requestKey });
          return;
        }

        auth.setVendorData(
          {
            id: String(store.id),
            description: store.description ?? "",
            vendor_status: store.vendor_status,
            market_id: store.market_id,
          },
          userId,
        );
      } catch {
        if (!active) return;

        setFailure({
          requestKey,
          error:
            "Your store couldn't be loaded. Check your connection and retry.",
        });
      }
    };

    void checkAccess();

    return () => {
      active = false;
    };
  }, [auth.setVendorData, requestKey, userId]);

  return {
    loading,
    hasAccess,
    error: currentFailure?.error,
    retry: () => setAttempt((currentAttempt) => currentAttempt + 1),
  };
}
