import { useRef, useState } from "react";
import { router } from "expo-router";
import { type QueryFilters, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";

import { consumerOrdersKey } from "@/src/features/app/consumer-tabs/orders/orderQueries";
import { useAuth } from "@/src/hooks/useAuth";
import { useScreenFocus } from "@/src/hooks/useScreenFocus";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";
import { requestVendorDelivery } from "@/src/features/app/vendor-screens/orders/vendorDeliveryApi";
import {
    fetchVendorOrderPage,
    getVendorOrderTabForStatus,
    orderTabs,
    vendorOrderDetailKey,
    vendorOrderListKey,
    vendorOrdersKey,
    type OrderTab,
    type VendorOrderAction,
} from "@/src/features/app/vendor-screens/orders/vendorOrderQueries";

export { formatVendorOrderTime } from "@/src/features/app/vendor-screens/orders/vendorOrderQueries";
export type {
    VendorOrderAction,
    VendorOrderCard,
} from "@/src/features/app/vendor-screens/orders/vendorOrderQueries";

type OrderConfirmation = {
    orderId: string;
    action: VendorOrderAction;
    alreadyPaid: boolean;
};

export const useVendorOrders = (
    selectedOrderId?: string,
    accessLoading = false,
) => {
    const auth = useAuth();
    const queryClient = useQueryClient();
    const isFocused = useScreenFocus();
    const waitingForAccess = accessLoading || auth.isLoading;
    const vendorId = waitingForAccess ? null : (auth.vendorData?.id ?? null);
    const userId = auth.session?.user.id ?? null;
    const currentVendorId = useRef(vendorId);
    const submitting = useRef(false);

    const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(
        null,
    );
    const [actionError, setActionError] = useState("");
    const [activeTab, setActiveTabState] = useState<OrderTab>("All");
    const [processingOrderId, setProcessingOrderId] = useState<string | null>(
        null,
    );
    const currentTab = useRef(activeTab);

    currentVendorId.current = vendorId;
    currentTab.current = activeTab;

    const ordersQuery = useInfiniteQuery({
        queryKey: selectedOrderId
            ? vendorOrderDetailKey(vendorId, selectedOrderId)
            : vendorOrderListKey(vendorId, activeTab),
        queryFn: ({ pageParam, signal }) =>
            fetchVendorOrderPage({
                vendorId,
                activeTab,
                selectedOrderId,
                cursor: pageParam,
                signal,
            }),
        initialPageParam: null as number | null,
        getNextPageParam: (page) => page.nextCursor,
        enabled: isFocused && Boolean(vendorId),
        staleTime: selectedOrderId
            ? 0
            : activeTab === "Completed" || activeTab === "Cancelled"
              ? 2 * 60_000
              : activeTab === "Confirmed" || activeTab === "Preparing"
                ? 10_000
                : 5_000,
        gcTime: 10 * 60_000,
    });

    const orders = ordersQuery.data?.pages.flatMap((page) => page.orders) ?? [];
    const loading =
        waitingForAccess || (Boolean(vendorId) && ordersQuery.isPending);
    const refresh = usePullToRefresh(
        ordersQuery.refetch,
        !loading && Boolean(vendorId),
    );

    const setActiveTab = (tab: OrderTab) => {
        if (currentTab.current === tab) return;

        void queryClient.invalidateQueries({
            queryKey: vendorOrderListKey(vendorId, tab),
            exact: true,
            refetchType: "none",
        });
        setActiveTabState(tab);
    };

    const handleBack = () => {
        if (router.canGoBack()) router.back();
    };

    const handleLoadMore = () => {
        if (!ordersQuery.hasNextPage || ordersQuery.isFetching) return;

        void ordersQuery.fetchNextPage({ cancelRefetch: false });
    };

    const openConfirmation = (orderId: string, action: VendorOrderAction) => {
        const order = orders.find((item) => item.id === orderId);

        if (!order || submitting.current) return;

        setActionError("");
        setConfirmation({
            orderId,
            action,
            alreadyPaid: order.paymentStatus === "paid",
        });
    };

    const closeConfirmation = () => {
        if (!submitting.current) setConfirmation(null);
    };

    const confirmOrderAction = async (pickedUpAt?: Date) => {
        if (!confirmation || !vendorId || submitting.current) return;

        const { orderId, action, alreadyPaid } = confirmation;

        submitting.current = true;
        setProcessingOrderId(orderId);
        setActionError("");

        try {
            await requestVendorDelivery({
                action: action === "paid" ? "paid" : "status",
                vendorOrderId: Number(orderId),
                ...(action !== "paid" ? { status: action } : {}),
                ...(action === "completed"
                    ? {
                          paid: !alreadyPaid,
                          pickedUpAt: pickedUpAt?.toISOString(),
                      }
                    : {}),
            });

            if (currentVendorId.current !== vendorId) return;

            setConfirmation(null);

            const affectedLists: QueryFilters[] = [
                { queryKey: vendorOrdersKey(vendorId) },
                { queryKey: consumerOrdersKey(userId) },
            ];

            await Promise.all(
                affectedLists.map((list) => queryClient.cancelQueries(list)),
            );

            const nextTab = !selectedOrderId && action !== "paid"
                ? getVendorOrderTabForStatus(action)
                : undefined;

            if (nextTab && currentVendorId.current === vendorId) {
                setActiveTab(nextTab);
            }

            await Promise.all(
                affectedLists.map((list) => queryClient.invalidateQueries(list)),
            );
        } catch (error) {
            if (currentVendorId.current === vendorId) {
                setActionError(
                    error instanceof Error
                        ? error.message
                        : "Could not update this order.",
                );
            }
        } finally {
            submitting.current = false;
            setProcessingOrderId(null);
        }
    };

    return {
        filterScope: `${userId ?? ""}:${vendorId ?? ""}`,
        handleLoadMore,
        loadingMore: ordersQuery.isFetchingNextPage,
        moreError: ordersQuery.isFetchNextPageError,
        activeTab,
        setActiveTab,
        orderTabs,
        orders,
        allOrders: orders,
        listLoaded: ordersQuery.data !== undefined,
        loading,
        loadError: ordersQuery.isError,
        refreshing: refresh.refreshing,
        handleRefresh: refresh.handleRefresh,
        processingOrderId,
        handleBack,
        handleOpenOrder: (id: string) =>
            router.push({
                pathname: "/(app)/(vendor-screens)/orders/vendor-details",
                params: { id },
            }),
        openConfirmation,
        closeConfirmation,
        confirmOrderAction,
        confirmation: waitingForAccess ? null : confirmation,
        actionError,
    };
};
