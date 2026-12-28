import { router } from "expo-router";
import { useState } from "react";

import { useAuth } from "@/src/hooks/useAuth";
import { useVendorOrderCount } from "@/src/hooks/useVendorOrderCount";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";
import { useSnackbar } from "@/src/hooks/useSnackbar";

const salesPeriods = ["Today", "This Week", "This Month"] as const;

export const useHome = () => {
  const auth = useAuth();
  const orders = useVendorOrderCount();
  const snackbar = useSnackbar();
  const firstName = auth.user?.first_name?.trim() || "Vendor";
  const canRefresh = !auth.isLoading && Boolean(auth.session);

  const [selectedPeriod, setSelectedPeriod] =
    useState<(typeof salesPeriods)[number]>("Today");

  const refresh = usePullToRefresh(async () => {
    if (!auth.session) return;

    try {
      await Promise.all([
        auth.fetchUserData(auth.session),
        orders.fetchOrderCount(),
      ]);
    } catch {
      snackbar.showSnackbar("Couldn’t refresh your dashboard. Try again.");
    }
  }, canRefresh);

  const handleSelectSalesPeriod = () => {
    setSelectedPeriod((currentPeriod) => {
      const currentIndex = salesPeriods.indexOf(currentPeriod);
      const nextIndex = (currentIndex + 1) % salesPeriods.length;

      return salesPeriods[nextIndex];
    });
  };

  return {
    orderCount: orders.orderCount,
    firstName,
    loading: auth.isLoading,
    selectedPeriod,
    handleSelectSalesPeriod,
    handleOpenOrders: () =>
      router.push("/(app)/(vendor-screens)/orders/vendor-orders"),
    canRefresh,
    refreshing: refresh.refreshing,
    handleRefresh: refresh.handleRefresh,
  };
};
