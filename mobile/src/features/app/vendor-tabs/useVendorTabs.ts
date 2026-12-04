import { useCallback, useEffect, useState } from "react";
import { useNavigation } from "expo-router";

import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";
import {
  switchAccountMode,
  type AccountModeNavigation,
} from "@/src/utils/switchAccountMode";

export const useVendorTabs = () => {
  const auth = useAuth();
  const navigation = useNavigation<AccountModeNavigation>("/(app)");
  const userId = auth.session?.user.id;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [verifiedUserId, setVerifiedUserId] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const handleSwitchToConsumer = useCallback(() => {
    if (switchAccountMode(navigation, "consumer")) {
      auth.setVendorData(null);
    }
  }, [navigation, auth.setVendorData]);

  const retry = useCallback(() => {
    setRetryCount((currentCount) => currentCount + 1);
  }, []);

  useEffect(() => {
    let isActive = true;

    if (auth.isLoading) return;

    const fetchVendor = async () => {
      setLoading(true);
      setError("");
      setVerifiedUserId(null);

      if (!userId) {
        handleSwitchToConsumer();
        return;
      }

      try {
        const response = await supabase
          .from("vendors")
          .select("id, description, vendor_status, market_id")
          .eq("user_id", userId)
          .eq("vendor_status", "approved")
          .maybeSingle();

        if (!isActive) return;

        if (response.error) throw new Error(response.error.message);

        if (!response.data) {
          handleSwitchToConsumer();
          return;
        }

        auth.setVendorData({
          id: String(response.data.id),
          description: response.data.description ?? "",
          vendor_status: response.data.vendor_status,
          market_id: response.data.market_id,
        });
        setVerifiedUserId(userId);
      } catch (fetchError) {
        if (!isActive) return;

        setError(
          "Your store couldn't be loaded. Check your connection and retry.",
        );
      } finally {
        if (isActive) setLoading(false);
      }
    };

    void fetchVendor();

    return () => {
      isActive = false;
    };
  }, [
    auth.isLoading,
    userId,
    auth.setVendorData,
    handleSwitchToConsumer,
    retryCount,
  ]);

  return {
    loading: auth.isLoading || loading,
    hasAccess: Boolean(userId && verifiedUserId === userId),
    error,
    retry,
    handleSwitchToConsumer,
  };
};
