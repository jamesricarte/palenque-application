import type { RiderAction } from "@/src/features/deliveries/deliveryActionCopy";

export const deliveryFilters = [
  "All",
  "New",
  "To pick up",
  "In transit",
  "Delivered",
] as const;

export type DeliveryStatus =
  "offered" | "assigned" | "picked_up" | "delivered" | "declined";

export type Delivery = {
  id: string;
  orderNumber?: string;
  totalAmount?: string;
  subtotal: string;
  deliveryFee?: string;
  phone?: string;
  status: DeliveryStatus;
  vendor: string;
  vendorImage?: string;
  pickupAddress: string;
  customer: string;
  customerInitials: string;
  customerImage?: string;
  dropoffAddress: string;
  items: {
    id: string;
    name: string;
    quantity: number;
    unit: string;
    priceLabel?: string;
    image?: number | string;
  }[];
  createdAt: string;
  acceptedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  payment: string;
  fulfillment: "delivery";
};

export const nextDeliveryActions: Partial<Record<DeliveryStatus, RiderAction>> = {
  offered: "accept",
  assigned: "pickup",
  picked_up: "complete",
};

export const deliveryStatusLabels: Record<DeliveryStatus, string> = {
  offered: "New request",
  assigned: "To pick up",
  picked_up: "In transit",
  delivered: "Delivered",
  declined: "Declined",
};

export const formatDeliveryTime = (value: string) => {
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
    hour12: true,
  });

  return `${dateLabel}, ${timeLabel}`;
};
