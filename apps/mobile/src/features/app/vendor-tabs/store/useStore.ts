import { useCallback, useState } from "react";
import { router, useFocusEffect, useNavigation } from "expo-router";

import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";
import { useVendorOrderCount } from "@/src/hooks/useVendorOrderCount";
import { getInitials } from "@palenque/shared-utils";
import {
  switchAccountMode,
  type AccountModeNavigation,
} from "@/src/utils/switchAccountMode";

type StoreDetails = {
  description: string;
  marketName: string;
  status: string;
  totalProducts: number;
  activeProducts: number;
};

export const useStore = () => {
  const auth = useAuth();
  const orders = useVendorOrderCount();
  const navigation = useNavigation<AccountModeNavigation>("/(app)");
  const vendorId = auth.vendorData?.id;
  const userId = auth.session?.user.id;
  const [details, setDetails] = useState<StoreDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const fetchStore = async () => {
        setRefreshing(true);
        setError("");

        try {
          if (!vendorId || !userId) {
            throw new Error("An approved vendor account is required.");
          }

          const responses = await Promise.all([
            supabase
              .from("vendors")
              .select("description, vendor_status, markets(name)")
              .eq("id", Number(vendorId))
              .eq("user_id", userId)
              .eq("vendor_status", "approved")
              .maybeSingle(),
            supabase
              .from("products")
              .select("id", { count: "exact", head: true })
              .eq("vendor_id", Number(vendorId))
              .neq("status", "deleted"),
            supabase
              .from("products")
              .select("id", { count: "exact", head: true })
              .eq("vendor_id", Number(vendorId))
              .eq("status", "active"),
          ]);

          if (!isActive) return;

          const failedResponse = responses.find((response) => response.error);

          if (failedResponse?.error) {
            throw new Error(failedResponse.error.message);
          }

          const vendor = responses[0].data as {
            description: string | null;
            vendor_status: string;
            markets: { name: string } | null;
          } | null;
          const totalCount = responses[1].count;
          const activeCount = responses[2].count;

          if (!vendor || totalCount === null || activeCount === null) {
            throw new Error("Store information is unavailable.");
          }

          const marketName = vendor.markets?.name?.trim() ?? "";

          setDetails({
            description:
              vendor.description?.trim() || "No store description yet.",
            marketName: marketName
              ? /public market/i.test(marketName)
                ? marketName
                : `${marketName} Public Market`
              : "Public market unavailable",
            status: vendor.vendor_status,
            totalProducts: totalCount,
            activeProducts: activeCount,
          });
        } catch (fetchError) {
          if (!isActive) return;

          setError(
            "Store information couldn't be loaded. Check your connection and retry.",
          );
        } finally {
          if (isActive) {
            setLoading(false);
            setRefreshing(false);
          }
        }
      };

      void fetchStore();

      return () => {
        isActive = false;
      };
    }, [vendorId, userId, retryCount]),
  );

  const retry = useCallback(() => {
    setRetryCount((currentCount) => currentCount + 1);
  }, []);

  const handleOpenProducts = useCallback(() => {
    router.navigate("/(app)/(vendor-tabs)/products");
  }, []);

  const handleOpenOrders = useCallback(() => {
    router.push("/(app)/(vendor-screens)/orders/vendor-orders");
  }, []);

  const handleOpenProfile = useCallback(() => {
    router.push("/(app)/profile-details");
  }, []);

  const handleSwitchToConsumer = useCallback(() => {
    if (switchAccountMode(navigation, "consumer")) {
      auth.setVendorData(null);
    }
  }, [navigation, auth.setVendorData]);

  return {
    orderCount: orders.orderCount,
    details,
    loading,
    refreshing,
    error,
    name:
      `${auth.user?.first_name ?? ""} ${auth.user?.last_name ?? ""}`.trim() ||
      "Your store",
    initials: getInitials(
      auth.user?.first_name ?? "",
      auth.user?.last_name ?? "",
    ),
    imageUrl: auth.user?.profile_image_url ?? null,
    retry,
    handleOpenProducts,
    handleOpenOrders,
    handleOpenProfile,
    handleSwitchToConsumer,
  };
};
