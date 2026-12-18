import {
    formatMoney,
    type Fulfillment,
} from "@/src/features/app/ordering/pricing";
import {
    formatOrderPayment,
    formatOrderUnit,
} from "@/src/features/app/orders/orderPresentation";
import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";

const orderTabs = ["New", "Confirmed", "Preparing", "Ready", "Completed", "Cancelled"];

type VendorOrderStatus =
    | "pending"
    | "confirmed"
    | "preparing"
    | "ready"
    | "completed"
    | "cancelled";

type VendorOrderItem = {
    id: string;
    name: string;
    priceLabel: string;
    unit: string;
    quantity: number;
    image: string;
};

type VendorOrderCard = {
    id: string;
    orderNumber: string;
    customerName: string;
    status: VendorOrderStatus;
    totalAmount: string;
    createdAt: string;
    paymentMethod: string;
    fulfillment: Fulfillment;
    orderItems: VendorOrderItem[];
};

type VendorOrdersSnapshot = {
    vendorId: string | null;
    orders: VendorOrderCard[];
    loadError: boolean;
};

const getSingleRelation = <T>(value: T | T[] | null | undefined): T | null => {
    if (!value) return null;

    return Array.isArray(value) ? value[0] ?? null : value;
};

const formatCreatedAt = (value: string | null | undefined) => {
    if (!value) return "Unknown date";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Unknown date";

    const dateLabel = date.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
    });

    const timeLabel = date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
    });

    return `${dateLabel}, ${timeLabel}`;
};

export const useVendorOrders = () => {
    const auth = useAuth();
    const vendorId = auth.vendorData?.id ?? null;
    const requestVersion = useRef(0);
    const currentVendorId = useRef(vendorId);

    const [activeTab, setActiveTab] = useState("New");
    const [snapshot, setSnapshot] = useState<VendorOrdersSnapshot | null>(null);
    const [processingOrderId, setProcessingOrderId] = useState<string | null>(
        null,
    );

    const currentSnapshot = snapshot?.vendorId === vendorId ? snapshot : null;
    const loading = auth.isLoading || !currentSnapshot;

    currentVendorId.current = vendorId;

    const handleBack = () => {
        if (router.canGoBack()) router.back();
    };

    const fetchVendorOrders = useCallback(async () => {
        if (auth.isLoading || currentVendorId.current !== vendorId) return;

        const requestId = ++requestVersion.current;
        const isCurrentRequest = () =>
            requestId === requestVersion.current &&
            currentVendorId.current === vendorId;

        try {
            if (!vendorId) {
                setSnapshot({ vendorId, orders: [], loadError: false });
                return;
            }

            const { data, error } = await supabase
                .from("vendor_orders")
                .select(`
                    id,
                    status,
                    subtotal,
                    order_id,
                    orders (
                        id,
                        order_number,
                        total_amount,
                        payment_method,
                        fulfillment,
                        created_at,
                        users (
                            first_name,
                            last_name
                        )
                    ),
                    order_items (
                        id,
                        quantity,
                        product_name,
                        unit,
                        unit_price,
                            portion_grams,
                        products (
                            id,
                            image_path
                        )
                    )
                `)
                .eq("vendor_id", Number(vendorId))
                .order("id", { ascending: false });

            if (!isCurrentRequest()) return;
            if (error) throw new Error(error.message);

            const mappedOrders = (data ?? []).map<VendorOrderCard>((vendorOrder: any) => {
                const order = getSingleRelation(vendorOrder?.orders);
                const customer = getSingleRelation(order?.users);
                const firstName = customer?.first_name ?? "Unknown";
                const lastName = customer?.last_name ?? "Customer";
                const customerName = `${firstName} ${lastName}`.trim();
                const orderItems = (Array.isArray(vendorOrder?.order_items)
                    ? vendorOrder.order_items
                    : []).map((item: any) => {
                    const product = getSingleRelation(item?.products);
                    const imagePath = product?.image_path ?? "";
                    const imageUrl = imagePath
                        ? supabase.storage.from("products")
                            .getPublicUrl(
                                imagePath,
                            ).data.publicUrl
                        : "";

                    return {
                        id: String(item.id),
                        name: item.product_name ?? "Unknown Product",
                        priceLabel: formatMoney(
                            Number(item.unit_price ?? 0),
                        ),
                        unit: formatOrderUnit(
                            item.unit,
                            Number(item.portion_grams ?? 0),
                        ),
                        quantity: Number(item.quantity ?? 0),
                        image: imageUrl,
                    };
                });

                return {
                    id: String(vendorOrder.id),
                    orderNumber: order?.order_number ??
                        `ORD-${vendorOrder.order_id}`,
                    customerName: customerName || "Unknown Customer",
                    status: (vendorOrder?.status ?? "pending") as VendorOrderStatus,
                    totalAmount: formatMoney(
                        Number(vendorOrder?.subtotal ?? order?.total_amount ?? 0),
                    ),
                    createdAt: formatCreatedAt(order?.created_at),
                    paymentMethod: formatOrderPayment(order?.payment_method),
                    fulfillment: order?.fulfillment === "pickup"
                        ? "pickup"
                        : "delivery",
                    orderItems,
                };
            });

            setSnapshot({ vendorId, orders: mappedOrders, loadError: false });
        } catch (error) {
            if (!isCurrentRequest()) return;

            console.error("Error fetching vendor orders:", error);
            setSnapshot((current) => ({
                vendorId,
                orders: current?.vendorId === vendorId ? current.orders : [],
                loadError: true,
            }));
        }
    }, [auth.isLoading, vendorId]);

    const refresh = usePullToRefresh(
        fetchVendorOrders,
        !loading && Boolean(vendorId),
    );

    useFocusEffect(
        useCallback(() => {
            void fetchVendorOrders();

            return () => {
                requestVersion.current += 1;
            };
        }, [fetchVendorOrders]),
    );

    const updateOrderStatus = useCallback(
        async (
            orderId: string,
            nextStatus: VendorOrderStatus,
            successTitle: string,
            successMessage: string,
        ) => {
            if (!vendorId || currentVendorId.current !== vendorId) return;

            try {
                setProcessingOrderId(orderId);

                const { error } = await supabase
                    .from("vendor_orders")
                    .update({ status: nextStatus })
                    .eq("id", Number(orderId));

                if (error) throw new Error(error.message);
                if (currentVendorId.current !== vendorId) return;

                setSnapshot((current) =>
                    current?.vendorId === vendorId
                        ? {
                            ...current,
                            orders: current.orders.map((order) =>
                                order.id === orderId
                                    ? { ...order, status: nextStatus }
                                    : order,
                            ),
                        }
                        : current,
                );

                Alert.alert(successTitle, successMessage);
                await fetchVendorOrders();
            } catch (error: any) {
                if (currentVendorId.current !== vendorId) return;

                console.error("Error updating vendor order status:", error);
                Alert.alert(
                    "Error",
                    error?.message || "Failed to update order status.",
                );
            } finally {
                setProcessingOrderId(null);
            }
        },
        [fetchVendorOrders, vendorId],
    );

    const handleAcceptOrder = useCallback((orderId: string) => {
        Alert.alert(
            "Accept Order",
            "Are you sure you want to accept this order?",
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Accept",
                    onPress: () =>
                        updateOrderStatus(
                            orderId,
                            "confirmed",
                            "Order Accepted",
                            "The order has been confirmed.",
                        ),
                },
            ],
        );
    }, [updateOrderStatus]);

    const handleDeclineOrder = useCallback((orderId: string) => {
        Alert.alert(
            "Decline Order",
            "Are you sure you want to decline this order?",
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Decline",
                    style: "destructive",
                    onPress: () =>
                        updateOrderStatus(
                            orderId,
                            "cancelled",
                            "Order Declined",
                            "The order has been declined.",
                        ),
                },
            ],
        );
    }, [updateOrderStatus]);

    const handleAdvanceOrderStatus = useCallback(
        (orderId: string, currentStatus: VendorOrderStatus) => {
            if (currentStatus === "confirmed") {
                Alert.alert(
                    "Start Preparing",
                    "Are you sure you want to start preparing this order?",
                    [
                        {
                            text: "Cancel",
                            style: "cancel",
                        },
                        {
                            text: "Confirm",
                            onPress: () =>
                                updateOrderStatus(
                                    orderId,
                                    "preparing",
                                    "Order Updated",
                                    "The order is now being prepared.",
                                ),
                        },
                    ],
                );

                return;
            }

            if (currentStatus === "preparing") {
                Alert.alert(
                    "Done Preparing",
                    "Are you sure this order is ready?",
                    [
                        {
                            text: "Cancel",
                            style: "cancel",
                        },
                        {
                            text: "Confirm",
                            onPress: () =>
                                updateOrderStatus(
                                    orderId,
                                    "ready",
                                    "Order Updated",
                                    "The order has been marked as ready.",
                                ),
                        },
                    ],
                );

                return;
            }

            if (currentStatus === "ready") {
                Alert.alert(
                    "Complete Order",
                    "Are you sure you want to mark this order as completed?",
                    [
                        {
                            text: "Cancel",
                            style: "cancel",
                        },
                        {
                            text: "Confirm",
                            onPress: () =>
                                updateOrderStatus(
                                    orderId,
                                    "completed",
                                    "Order Completed",
                                    "The order has been marked as completed.",
                                ),
                        },
                    ],
                );
            }
        },
        [updateOrderStatus],
    );

    const filteredOrders = useMemo(() => {
        const orders = currentSnapshot?.orders ?? [];

        if (activeTab === "New") {
            return orders.filter((order) => order.status === "pending");
        }

        if (activeTab === "Preparing") {
            return orders.filter((order) => order.status === "preparing");
        }

        if (activeTab === "Confirmed") {
            return orders.filter((order) => order.status === "confirmed");
        }

        if (activeTab === "Ready") {
            return orders.filter((order) => order.status === "ready");
        }

        if (activeTab === "Completed") {
            return orders.filter((order) => order.status === "completed");
        }

        if (activeTab === "Cancelled") {
            return orders.filter((order) => order.status === "cancelled");
        }

        return orders;
    }, [activeTab, currentSnapshot]);

    return {
        activeTab,
        setActiveTab,
        orderTabs,
        orders: filteredOrders,
        loading,
        loadError: currentSnapshot?.loadError ?? false,
        refreshing: refresh.refreshing,
        handleRefresh: refresh.handleRefresh,
        processingOrderId,
        handleBack,
        handleAcceptOrder,
        handleDeclineOrder,
        handleAdvanceOrderStatus,
    };
};
