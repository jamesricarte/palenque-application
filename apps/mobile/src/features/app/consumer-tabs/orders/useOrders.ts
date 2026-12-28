import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";

import {
  consumerOrdersKey,
  consumerOrdersStaleTime,
  fetchConsumerOrders,
  orderTabs,
  type OrderCursor,
  type OrderTab,
} from "@/src/features/app/consumer-tabs/orders/orderQueries";
import { useAuth } from "@/src/hooks/useAuth";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";
import { useScreenFocus } from "@/src/hooks/useScreenFocus";

export const useOrders = () => {
  const auth = useAuth();
  const userId = auth.session?.user.id ?? null;
  const focused = useScreenFocus();
  const queryClient = useQueryClient();
  const queryPrefix = consumerOrdersKey(userId);

  const [activeTab, setActiveTab] = useState<OrderTab>("All");
  const [expandedOrderIds, setExpandedOrderIds] = useState<string[]>([]);

  const ordersQuery = useInfiniteQuery({
    queryKey: [...queryPrefix, activeTab],
    queryFn: ({ pageParam, signal }) =>
      fetchConsumerOrders(activeTab, pageParam, signal),
    initialPageParam: null as OrderCursor | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: Boolean(userId) && !auth.isLoading && focused,
    staleTime: consumerOrdersStaleTime(activeTab),
    gcTime: 10 * 60_000,
  });

  const loading = auth.isLoading || (Boolean(userId) && ordersQuery.isPending);
  const refresh = usePullToRefresh(
    ordersQuery.refetch,
    !loading && Boolean(userId),
  );

  const selectTab = (tab: OrderTab) => {
    if (tab === activeTab) return;

    void queryClient.invalidateQueries({
      queryKey: [...queryPrefix, tab],
      exact: true,
      refetchType: "none",
    });
    setActiveTab(tab);
  };

  const loadMore = () => {
    if (!ordersQuery.hasNextPage || ordersQuery.isFetching) return;

    void ordersQuery.fetchNextPage({ cancelRefetch: false });
  };

  const handleOrderCardPress = (id: number | string) => {
    router.push(`/orders/${id}`);
  };

  const toggleOrderExpansion = (id: string) => {
    setExpandedOrderIds((current) =>
      current.includes(id)
        ? current.filter((orderId) => orderId !== id)
        : [...current, id],
    );
  };

  return {
    filterScope: userId,
    activeTab,
    selectTab,
    orderTabs,
    orders: ordersQuery.data?.pages.flatMap((page) => page.orders) ?? [],
    loading,
    hasData: Boolean(ordersQuery.data) || !userId,
    loadError: ordersQuery.isError && !ordersQuery.isFetchNextPageError,
    pageError: ordersQuery.isFetchNextPageError,
    loadingMore: ordersQuery.isFetchingNextPage,
    loadMore,
    refreshing: refresh.refreshing,
    handleRefresh: refresh.handleRefresh,
    expandedOrderIds,
    toggleOrderExpansion,
    handleOrderCardPress,
  };
};
