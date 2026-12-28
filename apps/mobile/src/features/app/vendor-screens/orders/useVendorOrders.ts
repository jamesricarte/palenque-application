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
import { useCallback, useRef, useState } from "react";
import { requestVendorDelivery } from "@/src/features/app/vendor-screens/orders/vendorDeliveryApi";
import { getPickupWindowLabel } from "@/src/features/app/checkout/pickupWindows";
import { getInitials } from "@palenque/shared-utils";

const orderTabs = ["All", "New", "Confirmed", "Preparing", "Ready", "Picked up", "Completed", "Cancelled"] as const;

type OrderTab = typeof orderTabs[number];

type VendorOrderStatus =
    | "pending"
    | "confirmed"
    | "preparing"
    | "ready"
    | "picked_up"
    | "completed"
    | "cancelled";

const statusByTab: Record<Exclude<OrderTab, "All">, VendorOrderStatus> = {
    New: "pending",
    Confirmed: "confirmed",
    Preparing: "preparing",
    Ready: "ready",
    "Picked up": "picked_up",
    Completed: "completed",
    Cancelled: "cancelled",
};

type VendorDelivery = {
    rider_id: string | null;
    accepted_at: string | null;
    picked_up_at: string | null;
    delivered_at: string | null;
    rider: {
        first_name: string | null;
        last_name: string | null;
        phone: string | null;
        profile_image_path: string | null;
        profileImageUrl?: string;
        vehicle: string | null;
        plate_number: string | null;
        service_area: string | null;
    } | null;
};

export type VendorOrderAction = "confirmed" | "cancelled" | "preparing" | "ready" | "completed" | "paid";

type OrderConfirmation = {
    orderId: string;
    action: VendorOrderAction;
    alreadyPaid: boolean;
};

type VendorOrderItem = {
    id: string;
    name: string;
    priceLabel: string;
    unit: string;
    quantity: number;
    image: string;
};

export type VendorOrderCard = {
    id: string;
    orderNumber: string;
    customerName: string;
    customerInitials: string;
    customerImage: string;
    customerPhone: string;
    status: VendorOrderStatus;
    totalAmount: string;
    payableTotal: string;
    deliveryFee: string;
    pickupMarket: string;
    createdAt: string;
    paymentMethod: string;
    paymentStatus: string;
    fulfillment: Fulfillment;
    orderItems: VendorOrderItem[];
    deliveryAssigned: boolean | null;
    deliveryAddress: string;
    pickupDate: string;
    pickupWindow: string;
    actualPickupAt: string;
    delivery: VendorDelivery | null;
};

type VendorOrdersSnapshot = {
    key: string;
    orders: VendorOrderCard[];
    loadError: boolean;
};

const getSingleRelation = <T>(value: T | T[] | null | undefined): T | null => {
    if (!value) return null;

    return Array.isArray(value) ? value[0] ?? null : value;
};

export const formatVendorOrderTime = (value: string | null | undefined) => {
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

export const useVendorOrders = (
    selectedOrderId?: string,
    accessLoading = false,
) => {
    const auth = useAuth();
    const vendorId = accessLoading ? null : (auth.vendorData?.id ?? null);
    const waitingForAccess = accessLoading || auth.isLoading;
    const requestVersion = useRef(0);
    const currentVendorId = useRef(vendorId);
    const currentRequestKey = useRef("");

    const submitting = useRef(false);

    const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
    const [actionError, setActionError] = useState("");
    const [pageSize, setPageSize] = useState(20);
    const [activeTab, setActiveTabState] = useState<OrderTab>("All");
    const [snapshot, setSnapshot] = useState<VendorOrdersSnapshot | null>(null);
    const [processingOrderId, setProcessingOrderId] = useState<string | null>(
        null,
    );

    const snapshotKey = JSON.stringify([vendorId, selectedOrderId, activeTab]);
    const requestKey = `${snapshotKey}:${pageSize}`;
    const currentSnapshot = snapshot?.key === snapshotKey ? snapshot : null;
    const loading = waitingForAccess || !currentSnapshot;

    const setActiveTab = (tab: OrderTab) => {
        if (activeTab === tab) return;

        requestVersion.current += 1;
        setSnapshot(null);
        setActiveTabState(tab);
        setPageSize(20);
    };

    currentVendorId.current = vendorId;
    currentRequestKey.current = requestKey;

    const handleBack = () => {
        if (router.canGoBack()) router.back();
    };

    const fetchVendorOrders = useCallback(async () => {
        if (waitingForAccess || currentRequestKey.current !== requestKey) return;

        const requestId = ++requestVersion.current;
        const isCurrentRequest = () =>
            requestId === requestVersion.current &&
            currentRequestKey.current === requestKey;

        try {
            if (!vendorId) {
                setSnapshot({ key: snapshotKey, orders: [], loadError: false });
                return;
            }

            let query = supabase
                .from("vendor_orders")
                .select(`
                    id,
                    status,
                    subtotal,
                    actual_pickup_at,
                    order_id,
                    orders (
                        id,
                        order_number,
                        total_amount,
                        delivery_fee,
                        pickup_market_name,
                        payment_method,
                        payment_status,
                        fulfillment,
                        created_at,
                        delivery_address_snapshot,
                        pickup_date,
                        pickup_window,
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
                `)
                .eq("vendor_id", Number(vendorId))
                .order("id", { ascending: false });

            if (!selectedOrderId && activeTab !== "All") {
                query = query.eq("status", statusByTab[activeTab]);
            }

            if (selectedOrderId) query = query.eq("id", Number(selectedOrderId));

            const { data, error } = await query.range(0, pageSize - 1);

            if (!isCurrentRequest()) return;
            if (error) throw new Error(error.message);

            const trackedOrders = (data ?? []).filter((item: any) =>
                getSingleRelation(item.orders)?.fulfillment === "delivery" &&
                (item.status === "ready" || Boolean(selectedOrderId)),
            );
            const assignmentEntries = await Promise.all(
                trackedOrders.map(async (item) => {
                    try {
                        const result = await requestVendorDelivery<{
                            delivery: VendorDelivery | null;
                            customerPhone?: string | null;
                        }>({
                            action: "detail",
                            vendorOrderId: item.id,
                            includeRider: Boolean(selectedOrderId),
                            includeCustomerPhone: Boolean(selectedOrderId),
                        });

                        const rider = result.delivery?.rider;

                        if (rider?.profile_image_path) {
                            rider.profileImageUrl = supabase.storage.from("users")
                                .getPublicUrl(rider.profile_image_path).data.publicUrl;
                        }

                        return [String(item.id), result] as const;
                    } catch {
                        return [String(item.id), undefined] as const;
                    }
                }),
            );
            const assignments = Object.fromEntries(assignmentEntries);

            if (!isCurrentRequest()) return;

            const mappedOrders = (data ?? []).map<VendorOrderCard>((vendorOrder: any) => {
                const order = getSingleRelation(vendorOrder?.orders);
                const customer = getSingleRelation(order?.users);
                const firstName = customer?.first_name?.trim() ?? "";
                const lastName = customer?.last_name?.trim() ?? "";
                const customerName = `${firstName} ${lastName}`.trim();
                const customerImage = customer?.profile_image_path
                    ? supabase.storage.from("users")
                        .getPublicUrl(customer.profile_image_path).data.publicUrl
                    : "";
                const deliveryDetails = assignments[String(vendorOrder.id)];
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
                    customerInitials: customerName ? getInitials(firstName, lastName) : "C",
                    customerImage,
                    customerPhone: deliveryDetails?.customerPhone ?? "",
                    status: (vendorOrder?.status ?? "pending") as VendorOrderStatus,
                    totalAmount: formatMoney(
                        Number(vendorOrder?.subtotal ?? order?.total_amount ?? 0),
                    ),
                    payableTotal: formatMoney(Number(order?.total_amount ?? 0)),
                    deliveryFee: formatMoney(Number(order?.delivery_fee ?? 0)),
                    pickupMarket: order?.pickup_market_name ?? "",
                    createdAt: formatVendorOrderTime(order?.created_at),
                    paymentMethod: formatOrderPayment(order?.payment_method),
                    paymentStatus: order?.payment_status ?? "pending",
                    fulfillment: order?.fulfillment === "pickup"
                        ? "pickup"
                        : "delivery",
                    orderItems,
                    deliveryAssigned: Object.hasOwn(assignments, String(vendorOrder.id)) && deliveryDetails === undefined
                        ? null
                        : Boolean(deliveryDetails?.delivery?.rider_id),
                    delivery: deliveryDetails?.delivery ?? null,
                    deliveryAddress: order?.delivery_address_snapshot ? ["street_address", "barangay", "city", "province", "postal_code"].map((field) => order.delivery_address_snapshot[field]).filter(Boolean).join(", ") : "",
                    pickupDate: order?.pickup_date ? new Date(`${order.pickup_date}T12:00:00`).toLocaleDateString("en-PH", { month: "long", day: "numeric", year: "numeric" }) : "",
                    pickupWindow: order?.pickup_window ? getPickupWindowLabel(order.pickup_window) : "",
                    actualPickupAt: vendorOrder.actual_pickup_at
                        ? formatVendorOrderTime(vendorOrder.actual_pickup_at)
                        : "",
                };
            });

            setSnapshot({ key: snapshotKey, orders: mappedOrders, loadError: false });
        } catch (error) {
            if (!isCurrentRequest()) return;

            console.error("Error fetching vendor orders:", error);
            setSnapshot((current) => ({
                key: snapshotKey,
                orders: current?.key === snapshotKey ? current.orders : [],
                loadError: true,
            }));
        }
    }, [waitingForAccess, vendorId, pageSize, selectedOrderId, activeTab, requestKey, snapshotKey]);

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

    const openConfirmation = (orderId: string, action: VendorOrderAction) => {
        const order = currentSnapshot?.orders.find((item) => item.id === orderId);

        if (!order || submitting.current) return;

        setActionError("");
        setConfirmation({ orderId, action, alreadyPaid: order.paymentStatus === "paid" });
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
                ...(action === "completed" ? { paid: !alreadyPaid, pickedUpAt: pickedUpAt?.toISOString() } : {}),
            });

            if (currentVendorId.current !== vendorId) return;

            setConfirmation(null);
            await fetchVendorOrders();
        } catch (error) {
            if (currentVendorId.current === vendorId) {
                setActionError(error instanceof Error ? error.message : "Could not update this order.");
            }
        } finally {
            submitting.current = false;
            setProcessingOrderId(null);
        }
    };

    const orders = currentSnapshot?.orders ?? [];

    return {
        hasMore: !selectedOrderId && (currentSnapshot?.orders.length ?? 0) >= pageSize,
        handleLoadMore: () => setPageSize((current) => current + 20),
        activeTab,
        setActiveTab,
        orderTabs,
        orders,
        allOrders: orders,
        loading,
        loadError: currentSnapshot?.loadError ?? false,
        refreshing: refresh.refreshing,
        handleRefresh: refresh.handleRefresh,
        processingOrderId,
        handleBack,
        openConfirmation,
        closeConfirmation,
        confirmOrderAction,
        confirmation: waitingForAccess ? null : confirmation,
        actionError,
    };
};
