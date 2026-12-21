import { getInitials } from "@palenque/shared-utils";

import type { Delivery } from "@/src/features/deliveries/deliveryData";
import { supabase } from "@/src/config/supabaseClient";

const money = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

const one = (value: any) => (Array.isArray(value) ? value[0] : value);
const imageUrl = (bucket: string, path?: string) =>
  path
    ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
    : undefined;

export const mapDelivery = (row: any): Delivery => {
  const vendorOrder = one(row.vendor_orders) || {};
  const order = one(vendorOrder.orders) || {};
  const vendor = one(vendorOrder.vendors) || {};
  const vendorUser = one(vendor.users) || {};
  const customer = one(order.users) || {};
  const address = order.delivery_address_snapshot || one(order.addresses) || {};
  const market = one(vendor.markets) || {};
  const customerName = [customer.first_name, customer.last_name]
    .filter(Boolean)
    .join(" ");

  return {
    id: String(row.id),
    orderNumber: order.order_number || String(row.vendor_order_id),
    totalAmount: money.format(Number(order.total_amount ?? 0)),
    subtotal: money.format(Number(vendorOrder.subtotal ?? 0)),
    deliveryFee: money.format(Number(order.delivery_fee ?? 0)),
    phone: address.phone || address.phone_number || customer.phone || "",
    status: row.status,
    vendor:
      vendor.store_name ||
      vendor.name ||
      [vendorUser.first_name, vendorUser.last_name].filter(Boolean).join(" ") ||
      "Vendor",
    vendorImage: imageUrl("users", vendorUser.profile_image_path),
    pickupAddress: market.name || vendor.address || "Vendor stall",
    customer: customerName || "Customer",
    customerInitials: customerName
      ? getInitials(customer.first_name ?? "", customer.last_name ?? "")
      : "C",
    customerImage: imageUrl("users", customer.profile_image_path),
    dropoffAddress: [
      address.street_address,
      address.barangay,
      address.city,
      address.province,
    ]
      .filter(Boolean)
      .join(", "),
    createdAt: row.created_at,
    acceptedAt: row.accepted_at ?? undefined,
    pickedUpAt: row.picked_up_at ?? undefined,
    deliveredAt: row.delivered_at ?? undefined,
    payment: order.payment_status === "paid" ? "Paid" : "Cash on delivery",
    fulfillment: "delivery",
    items: (vendorOrder.order_items || []).map((item: any) => ({
      id: String(item.id),
      name: item.product_name,
      quantity: item.quantity,
      unit: item.portion_grams ? item.portion_grams + " g portion" : item.unit,
      priceLabel: money.format(Number(item.unit_price ?? 0)),
      image: imageUrl("products", one(item.products)?.image_path),
    })),
  };
};
