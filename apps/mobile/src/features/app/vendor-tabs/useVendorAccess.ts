import { useEffect, useState } from "react";

import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";

type VendorAccessResult = {
  requestKey: string;
  allowed: boolean;
  error?: string;
};

export function useVendorAccess() {
  const auth = useAuth();
  const userId = auth.session?.user.id;

  const [result, setResult] = useState<VendorAccessResult>();
  const [attempt, setAttempt] = useState(0);

  const requestKey = userId && `${userId}:${attempt}`;
  const currentResult = result?.requestKey === requestKey ? result : undefined;
  const loading = auth.isLoading || Boolean(requestKey && !currentResult);
  const hasAccess = Boolean(
    currentResult?.allowed &&
    auth.roles?.includes("vendor") &&
    !auth.roles.includes("admin") &&
    auth.vendorData?.vendor_status === "approved",
  );

  useEffect(() => {
    if (auth.isLoading || !userId || !requestKey) return;

    let active = true;

    const checkAccess = async () => {
      try {
        const roles = await auth.refreshRoles();

        if (!active) return;
        if (!roles.includes("vendor") || roles.includes("admin")) {
          setResult({ requestKey, allowed: false });
          return;
        }

        const response = await supabase
          .from("vendors")
          .select("id, description, vendor_status, market_id")
          .eq("user_id", userId)
          .eq("vendor_status", "approved")
          .maybeSingle();

        if (!active) return;
        if (response.error) throw new Error(response.error.message);

        const store = response.data;

        auth.setVendorData(
          store
            ? {
                id: String(store.id),
                description: store.description ?? "",
                vendor_status: store.vendor_status,
                market_id: store.market_id,
              }
            : null,
        );
        setResult({ requestKey, allowed: Boolean(store) });
      } catch {
        if (!active) return;

        setResult({
          requestKey,
          allowed: false,
          error:
            "Your store couldn't be loaded. Check your connection and retry.",
        });
      }
    };

    void checkAccess();

    return () => {
      active = false;
    };
  }, [auth.isLoading, auth.refreshRoles, auth.setVendorData, requestKey, userId]);

  return {
    loading,
    hasAccess,
    error: currentResult?.error,
    retry: () => setAttempt((currentAttempt) => currentAttempt + 1),
  };
}
