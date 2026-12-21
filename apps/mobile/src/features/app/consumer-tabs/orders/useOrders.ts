import {
    formatMoney,
    type Fulfillment,
} from "@/src/features/app/ordering/pricing";
import {
    formatOrderPayment,
    formatOrderUnit,
} from "@/src/features/app/orders/orderPresentation";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";
import { getInitials } from "@palenque/shared-utils";

const orderTabs = [
    "All",
    "Pending",
    "Preparing",
    "Ready",
    "Completed",
    "Cancelled",
];

type OrderStatus =
    | "pending"
    | "confirmed"
    | "preparing"
    | "ready"
    | "picked_up"
    | "completed"
    | "cancelled";

type OrderItem = {
    id: string;
    name: string;
    priceLabel: string;
    unit: string;
    quantity: number;
    image: string;
};

type VendorOrder = {
    id: string;
    vendorName: string;
    vendorImage: string | null;
    vendorInitials: string;
    items: OrderItem[];
};

type OrderCard = {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    totalAmount: string;
    totalItems: number;
    createdAt: string;
    paymentMethod: string;
    fulfillment: Fulfillment;
    vendorOrders: VendorOrder[];
};

type OrdersSnapshot = {
    userId: string | null;
    orders: OrderCard[];
    loadError: boolean;
};

const getSingleRelation = <T>(value: T | T[] | null | undefined): T | null => {
    if (!value) return null;

    return Array.isArray(value) ? value[0] ?? null : value;
};

const statusPriority: Record<OrderStatus, number> = {
    pending: 1,
    confirmed: 2,
    preparing: 3,
    ready: 4,
    picked_up: 4.5,
    completed: 5,
    cancelled: 6,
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

const getSlowestStatus = (
    statuses: Array<string | null | undefined>,
): OrderStatus => {
    const sanitizedStatuses = statuses.filter(
        (status): status is OrderStatus =>
            status === "pending" ||
            status === "confirmed" ||
            status === "preparing" ||
            status === "ready" ||
            status === "picked_up" ||
            status === "completed" ||
            status === "cancelled",
    );

    if (sanitizedStatuses.length === 0) return "pending";

    if (sanitizedStatuses.every((status) => status === "cancelled")) {
        return "cancelled";
    }

    const activeStatuses = sanitizedStatuses.filter((status) =>
        status !== "cancelled"
    );

    return activeStatuses.reduce<OrderStatus>(
        (slowest, current) =>
            statusPriority[current] < statusPriority[slowest]
                ? current
                : slowest,
        activeStatuses[0] ?? "pending",
    );
};

export const useOrders = () => {
    const auth = useAuth();
    const userId = auth.session?.user.id ?? null;
    const requestVersion = useRef(0);

    const [activeTab, setActiveTab] = useState("All");
    const [snapshot, setSnapshot] = useState<OrdersSnapshot | null>(null);
    const [expandedOrderIds, setExpandedOrderIds] = useState<string[]>([]);

    const currentSnapshot = snapshot?.userId === userId ? snapshot : null;
    const loading = auth.isLoading || !currentSnapshot;

    const handleOrderCardPress = (id: number | string) => {
        router.push(`/orders/${id}`);
    };

    const toggleOrderExpansion = (id: string) => {
        setExpandedOrderIds((current) =>
            current.includes(id)
                ? current.filter((orderId) => orderId !== id)
                : [...current, id]
        );
    };

    const fetchOrders = useCallback(async () => {
        if (auth.isLoading) return;

        const requestId = ++requestVersion.current;

        try {
            if (!userId) {
                setSnapshot({ userId, orders: [], loadError: false });
                return;
            }

            const { data, error } = await supabase
                .from("orders")
                .select(`
                    id,
                    order_number,
                    total_amount,
                    payment_method,
                    fulfillment,
                    created_at,
                    vendor_orders (
                        id,
                        status,
                        vendor_id,
                        vendors (
                            id,
                            user_id,
                            users (
                                first_name,
                                last_name,
                                profile_image_path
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
                    )
                `)
                .eq("user_id", userId)
                .order("created_at", { ascending: false });

            if (requestId !== requestVersion.current) return;
            if (error) throw new Error(error.message);

            const mappedOrders = (data ?? []).map<OrderCard>((order: any) => {
                const vendorOrders = (Array.isArray(order.vendor_orders)
                    ? order.vendor_orders
                    : []).map((vendorOrder: any) => {
                        const vendor = getSingleRelation(vendorOrder?.vendors);
                        const vendorUser = getSingleRelation(vendor?.users);
                        const firstName = vendorUser?.first_name ?? "Unknown";
                        const lastName = vendorUser?.last_name ?? "Vendor";
                        const vendorName = `${firstName} ${lastName}`.trim();
                        const vendorImagePath =
                            vendorUser?.profile_image_path ?? "";
                        const vendorImage = vendorImagePath
                            ? supabase.storage.from("users").getPublicUrl(
                                vendorImagePath,
                            ).data.publicUrl
                            : null;

                        return {
                            id: String(vendorOrder.id),
                            vendorName: vendorName || "Unknown Vendor",
                            vendorImage,
                            vendorInitials: getInitials(firstName, lastName),
                            items: (Array.isArray(vendorOrder?.order_items)
                                ? vendorOrder.order_items
                                : []).map((item: any) => {
                                    const product = getSingleRelation(
                                        item?.products,
                                    );
                                    const imagePath = product?.image_path ?? "";
                                    const imageUrl = imagePath
                                        ? supabase.storage.from("products")
                                            .getPublicUrl(
                                                imagePath,
                                            ).data.publicUrl
                                        : "";

                                    return {
                                        id: String(item.id),
                                        name: item.product_name ??
                                            "Unknown Product",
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
                                }),
                        };
                    });

                const totalItems = vendorOrders.reduce(
                    (sum: number, vendorOrder: VendorOrder) =>
                        sum +
                        vendorOrder.items.reduce(
                            (itemSum: number, item: OrderItem) =>
                                itemSum + item.quantity,
                            0,
                        ),
                    0,
                );

                return {
                    id: String(order.id),
                    orderNumber: order.order_number ?? `ORD-${order.id}`,
                    status: getSlowestStatus(
                        (Array.isArray(order.vendor_orders)
                            ? order.vendor_orders
                            : []).map((vendorOrder: any) =>
                                vendorOrder?.status
                            ),
                    ),
                    totalAmount: formatMoney(
                        Number(order.total_amount ?? 0),
                    ),
                    totalItems,
                    createdAt: formatCreatedAt(order.created_at),
                    paymentMethod: formatOrderPayment(order.payment_method),
                    fulfillment: order.fulfillment === "pickup"
                        ? "pickup"
                        : "delivery",
                    vendorOrders,
                };
            });

            setSnapshot({ userId, orders: mappedOrders, loadError: false });
        } catch (error) {
            if (requestId !== requestVersion.current) return;

            console.error("Error fetching orders:", error);
            setSnapshot((current) => ({
                userId,
                orders: current?.userId === userId ? current.orders : [],
                loadError: true,
            }));
        }
    }, [auth.isLoading, userId]);

    const refresh = usePullToRefresh(fetchOrders, !loading && Boolean(userId));

    useFocusEffect(
        useCallback(() => {
            void fetchOrders();

            return () => {
                requestVersion.current += 1;
            };
        }, [fetchOrders]),
    );

    const filteredOrders = useMemo(() => {
        const orders = currentSnapshot?.orders ?? [];

        if (activeTab === "All") return orders;
        if (activeTab === "Pending") {
            return orders.filter((order) =>
                order.status === "pending" || order.status === "confirmed"
            );
        }
        return orders.filter((order) =>
            order.status.toLowerCase() === activeTab.toLowerCase()
        );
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
        expandedOrderIds,
        toggleOrderExpansion,
        handleOrderCardPress,
    };
};
