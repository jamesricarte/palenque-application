import { riderApi } from "@/src/config/riderApi";
import type {
  deliveryFilters,
  Delivery,
  DeliveryStatus,
} from "@/src/features/deliveries/deliveryData";
import { mapDelivery } from "@/src/features/deliveries/mapDelivery";

export type DeliveryFilter = (typeof deliveryFilters)[number];

const filterStatuses: Partial<Record<DeliveryFilter, DeliveryStatus>> = {
  New: "offered",
  "To pick up": "assigned",
  "In transit": "picked_up",
  Delivered: "delivered",
};

export const deliveryListKey = (accountId: string | undefined) =>
  ["rider-deliveries", accountId] as const;

export const deliveryFilterKey = (
  accountId: string | undefined,
  filter: DeliveryFilter,
) => [...deliveryListKey(accountId), filter] as const;

export const fetchDeliveryPage = async (
  accountId: string | undefined,
  filter: DeliveryFilter,
  beforeId: number | null,
  signal: AbortSignal,
) => {
  if (!accountId) throw new Error("Please sign in again.");

  const result = await riderApi(
    "list",
    { status: filterStatuses[filter], beforeId, limit: 20 },
    { signal, accountId },
  );

  const deliveries: Delivery[] = (result.deliveries ?? []).map(mapDelivery);
  const nextBeforeId: number | null = result.nextBeforeId ?? null;

  return { deliveries, nextBeforeId };
};
