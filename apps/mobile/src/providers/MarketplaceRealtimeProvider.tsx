import { useCallback, type PropsWithChildren } from "react";
import {
  useMarketplaceBroadcast,
  type MarketplaceChange,
} from "@palenque/native-notifications";
import {
  useQueryClient,
  type QueryFilters,
  type QueryKey,
} from "@tanstack/react-query";

import { supabase } from "@/src/config/supabaseClient";
import { consumerOrdersKey } from "@/src/features/app/consumer-tabs/orders/orderQueries";
import { vendorOrdersKey } from "@/src/features/app/vendor-screens/orders/vendorOrderQueries";
import { hasCompleteProfile } from "@/src/features/auth/phoneAuth";
import { useAuth } from "@/src/hooks/useAuth";

function orderChangeFilters(
  queryKey: QueryKey,
  change: MarketplaceChange | undefined,
): QueryFilters {
  if (!change) return { queryKey };

  const changedDetails = new Set(change.detailIds?.map(String));

  return {
    queryKey,
    predicate: (query) => {
      const [kind, id] = query.queryKey.slice(queryKey.length);

      if (kind === "detail") {
        return Boolean(change.allDetails || changedDetails.has(String(id)));
      }

      if (kind === "pending-count") return change.pendingCountChanged === true;

      return true;
    },
  };
}

export function MarketplaceRealtimeProvider({ children }: PropsWithChildren) {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const userId =
    !auth.isLoading &&
    !auth.profileError &&
    !auth.requiresPhoneVerification &&
    !auth.roles?.includes("admin") &&
    hasCompleteProfile(auth.user)
      ? auth.session?.user.id
      : undefined;
  const consumerId = auth.roles?.includes("consumer") ? userId : undefined;
  const vendorId =
    userId &&
    auth.roles?.includes("vendor") &&
    auth.vendorData?.vendor_status === "approved"
      ? auth.vendorData.id
      : undefined;

  const refreshConsumerOrders = useCallback(
    async (change: MarketplaceChange | undefined) => {
      if (!consumerId) return;

      const filters = orderChangeFilters(consumerOrdersKey(consumerId), change);
      await queryClient.cancelQueries(filters);
      await queryClient.invalidateQueries(filters);
    },
    [consumerId, queryClient],
  );

  const refreshVendorOrders = useCallback(
    async (change: MarketplaceChange | undefined) => {
      if (!vendorId) return;

      const filters = orderChangeFilters(vendorOrdersKey(vendorId), change);
      await queryClient.cancelQueries(filters);
      await queryClient.invalidateQueries(filters);
    },
    [queryClient, vendorId],
  );

  useMarketplaceBroadcast(
    supabase,
    "consumer",
    consumerId,
    refreshConsumerOrders,
  );
  useMarketplaceBroadcast(
    supabase,
    "vendor",
    vendorId ? userId : undefined,
    refreshVendorOrders,
  );

  return children;
}
