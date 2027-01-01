import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/src/config/supabaseClient";
import { vendorOrdersKey } from "@/src/features/app/vendor-screens/orders/vendorOrderQueries";
import { useAuth } from "@/src/hooks/useAuth";
import { useScreenFocus } from "@/src/hooks/useScreenFocus";

export const useVendorOrderCount = () => {
  const auth = useAuth();
  const focused = useScreenFocus();
  const vendorId = auth.vendorData?.id ?? null;
  const userId = auth.session?.user.id ?? null;
  const canLoad = Boolean(vendorId && userId) && !auth.isLoading;
  const orderCountQuery = useQuery({
    queryKey: [...vendorOrdersKey(vendorId), "pending-count", userId],
    queryFn: async ({ signal }) => {
      const { count, error } = await supabase
        .from("vendor_orders")
        .select("id", { count: "exact", head: true })
        .eq("vendor_id", Number(vendorId))
        .eq("status", "pending")
        .abortSignal(signal);

      if (error) throw error;
      return count ?? 0;
    },
    enabled: canLoad && focused,
    retry: false,
  });

  return {
    orderCount: canLoad ? (orderCountQuery.data ?? 0) : 0,
    fetchOrderCount: async () => {
      if (canLoad) await orderCountQuery.refetch();
    },
  };
};
