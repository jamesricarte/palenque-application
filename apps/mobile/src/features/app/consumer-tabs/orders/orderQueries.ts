import { supabase } from "@/src/config/supabaseClient";
import {
  formatMoney,
  type Fulfillment,
} from "@/src/features/app/ordering/pricing";
import {
  formatOrderPayment,
  formatOrderUnit,
} from "@/src/features/app/orders/orderPresentation";
import { getInitials } from "@palenque/shared-utils";

export const orderTabs = [
  "All",
  "Pending",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
] as const;

export type OrderTab = (typeof orderTabs)[number];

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

export type OrderCursor = {
  createdAt: string;
  id: number;
};

const pageSize = 20;

export const consumerOrdersKey = (userId: string | null) =>
  ["consumer-orders", userId] as const;

export const consumerOrderDetailKey = (userId: string | null, orderId: string) =>
  [...consumerOrdersKey(userId), "detail", orderId] as const;

export const consumerOrdersStaleTime = (tab: OrderTab) =>
  tab === "Completed" || tab === "Cancelled" ? 60_000 : 5_000;

const getSingleRelation = <T>(value: T | T[] | null | undefined): T | null => {
  if (!value) return null;

  return Array.isArray(value) ? (value[0] ?? null) : value;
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

  const activeStatuses = sanitizedStatuses.filter(
    (status) => status !== "cancelled",
  );

  return activeStatuses.reduce<OrderStatus>(
    (slowest, current) =>
      statusPriority[current] < statusPriority[slowest] ? current : slowest,
    activeStatuses[0] ?? "pending",
  );
};

export const fetchConsumerOrders = async (
  tab: OrderTab,
  cursor: OrderCursor | null,
  signal: AbortSignal,
) => {
  const { data, error } = await supabase
    .rpc("list_consumer_orders", {
      requested_status: tab.toLowerCase(),
      ...(cursor && {
        before_created_at: cursor.createdAt,
        before_id: cursor.id,
      }),
    })
    .select(
      `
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
        `,
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .abortSignal(signal);

  if (error) throw error;

  const visibleOrders = (data ?? []).slice(0, pageSize);
  const lastOrder = visibleOrders.at(-1);
  const orders = visibleOrders.map<OrderCard>((order) => {
    const vendorOrders = (order.vendor_orders ?? []).map((vendorOrder) => {
      const vendor = getSingleRelation(vendorOrder?.vendors);
      const vendorUser = getSingleRelation(vendor?.users);
      const firstName = vendorUser?.first_name ?? "Unknown";
      const lastName = vendorUser?.last_name ?? "Vendor";
      const vendorName = `${firstName} ${lastName}`.trim();
      const vendorImagePath = vendorUser?.profile_image_path ?? "";
      const vendorImage = vendorImagePath
        ? supabase.storage.from("users").getPublicUrl(vendorImagePath).data
            .publicUrl
        : null;

      return {
        id: String(vendorOrder.id),
        vendorName: vendorName || "Unknown Vendor",
        vendorImage,
        vendorInitials: getInitials(firstName, lastName),
        items: (vendorOrder.order_items ?? []).map((item) => {
          const product = getSingleRelation(item?.products);
          const imagePath = product?.image_path ?? "";
          const imageUrl = imagePath
            ? supabase.storage.from("products").getPublicUrl(imagePath).data
                .publicUrl
            : "";

          return {
            id: String(item.id),
            name: item.product_name ?? "Unknown Product",
            priceLabel: formatMoney(Number(item.unit_price ?? 0)),
            unit: formatOrderUnit(item.unit, Number(item.portion_grams ?? 0)),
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
          (itemSum: number, item: OrderItem) => itemSum + item.quantity,
          0,
        ),
      0,
    );

    return {
      id: String(order.id),
      orderNumber: order.order_number ?? `ORD-${order.id}`,
      status: getSlowestStatus(
        order.vendor_orders.map((vendorOrder) => vendorOrder.status),
      ),
      totalAmount: formatMoney(Number(order.total_amount ?? 0)),
      totalItems,
      createdAt: formatCreatedAt(order.created_at),
      paymentMethod: formatOrderPayment(order.payment_method),
      fulfillment: order.fulfillment === "pickup" ? "pickup" : "delivery",
      vendorOrders,
    };
  });

  return {
    orders,
    nextCursor:
      lastOrder && (data?.length ?? 0) > pageSize
        ? { createdAt: lastOrder.created_at, id: lastOrder.id }
        : undefined,
  };
};
