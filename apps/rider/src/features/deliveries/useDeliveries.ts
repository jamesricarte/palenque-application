import { useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";

import {
  deliveryFilters,
  type Delivery,
} from "@/src/features/deliveries/deliveryData";
import {
  deliveryFilterKey,
  fetchDeliveryPage,
  type DeliveryFilter,
} from "@/src/features/deliveries/deliveryListQuery";
import type { RiderAction } from "@/src/features/deliveries/deliveryActionCopy";
import { useDeliveryActionConfirmation } from "@/src/features/deliveries/hooks/modals/useDeliveryActionConfirmation";
import { useDeliveryStateContext } from "@/src/providers/DeliveryProvider";
import useAuth from "@/src/hooks/useAuth";
import { useScreenFocus } from "@/src/hooks/useScreenFocus";

const useDeliveries = () => {
  const router = useRouter();
  const auth = useAuth();
  const deliveryState = useDeliveryStateContext();
  const actions = useDeliveryActionConfirmation();
  const queryClient = useQueryClient();
  const focused = useScreenFocus();
  const accountId = auth.session?.user.id;

  const [selectedFilter, setSelectedFilter] = useState<DeliveryFilter>("All");

  const deliveriesQuery = useInfiniteQuery({
    queryKey: deliveryFilterKey(accountId, selectedFilter),
    queryFn: ({ pageParam, signal }) =>
      fetchDeliveryPage(accountId, selectedFilter, pageParam, signal),
    initialPageParam: null as number | null,
    getNextPageParam: (page) => page.nextBeforeId,
    enabled: Boolean(accountId && focused),
    staleTime: selectedFilter === "Delivered" ? 60_000 : 5_000,
    gcTime: 10 * 60_000,
  });

  const visibleDeliveries = useMemo(
    () => deliveriesQuery.data?.pages.flatMap((page) => page.deliveries) ?? [],
    [deliveriesQuery.data],
  );

  const selectFilter = (filter: DeliveryFilter) => {
    if (filter === selectedFilter) return;

    void queryClient.invalidateQueries({
      queryKey: deliveryFilterKey(accountId, filter),
      exact: true,
      refetchType: "none",
    });
    setSelectedFilter(filter);
  };

  const refresh = () => {
    if (accountId) void deliveriesQuery.refetch();
  };

  const loadMore = () => {
    if (deliveriesQuery.hasNextPage && !deliveriesQuery.isFetching) {
      void deliveriesQuery.fetchNextPage({ cancelRefetch: false });
    }
  };

  const handleOpenDelivery = (id: string) => {
    router.push({ pathname: "/deliveries/[id]", params: { id } });
  };

  const handleAction = (delivery: Delivery, action: RiderAction) => {
    actions.request(delivery, action, () => {
      void deliveryState.action(delivery.id, action);
    });
  };

  return {
    filterScope: accountId,
    actions,
    processingId: deliveryState.processingId,
    handleAction,
    loading: deliveriesQuery.isPending,
    updating: deliveriesQuery.isFetching,
    hasMore: deliveriesQuery.hasNextPage,
    loadingMore: deliveriesQuery.isFetchingNextPage,
    paginationError: deliveriesQuery.isFetchNextPageError,
    loaded: deliveriesQuery.data !== undefined,
    error: deliveriesQuery.error?.message ?? "",
    refresh,
    loadMore,
    deliveryFilters,
    selectedFilter,
    selectFilter,
    visibleDeliveries,
    handleOpenDelivery,
  };
};

export default useDeliveries;
