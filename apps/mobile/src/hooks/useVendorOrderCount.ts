import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";

import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";

export const useVendorOrderCount = () => {
  const auth = useAuth();
  const vendorId = auth.vendorData?.id ?? null;
  const userId = auth.session?.user.id ?? null;
  const requestVersion = useRef(0);
  const currentAccount = useRef({ vendorId, userId });

  const [snapshot, setSnapshot] = useState<{
    vendorId: string | null;
    userId: string | null;
    count: number;
  } | null>(null);

  currentAccount.current = { vendorId, userId };

  const fetchOrderCount = useCallback(async () => {
    const requestId = ++requestVersion.current;
    const isCurrent = () =>
      requestId === requestVersion.current &&
      currentAccount.current.vendorId === vendorId &&
      currentAccount.current.userId === userId;

    if (!vendorId || !userId || auth.isLoading) return;

    try {
      const { count, error } = await supabase
        .from("vendor_orders")
        .select("id", { count: "exact", head: true })
        .eq("vendor_id", Number(vendorId))
        .eq("status", "pending");

      if (error) throw error;
      if (isCurrent()) setSnapshot({ vendorId, userId, count: count ?? 0 });
    } catch (error) {
      if (isCurrent())
        console.error("Error fetching vendor order count:", error);
    }
  }, [vendorId, userId, auth.isLoading]);

  useFocusEffect(
    useCallback(() => {
      void fetchOrderCount();

      return () => {
        requestVersion.current += 1;
      };
    }, [fetchOrderCount]),
  );

  return {
    orderCount:
      snapshot?.vendorId === vendorId && snapshot?.userId === userId
        ? snapshot.count
        : 0,
    fetchOrderCount,
  };
};
