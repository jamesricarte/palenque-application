import { riderApi } from "@/src/config/riderApi";
import { deliveryListKey } from "@/src/features/deliveries/deliveryListQuery";
import { mapDelivery } from "@/src/features/deliveries/mapDelivery";

export const deliveryDetailKey = (accountId: string | undefined, id: string) =>
  [...deliveryListKey(accountId), "detail", id] as const;

export const isDeliveryUnavailable = (failure: unknown) => {
  const status = (failure as { status?: number } | null)?.status;

  return status === 403 || status === 404;
};

export async function fetchDeliveryDetail(
  accountId: string | undefined,
  id: string,
  signal?: AbortSignal,
) {
  const deliveryId = Number(id);

  if (!accountId || !Number.isSafeInteger(deliveryId) || deliveryId < 1) {
    return null;
  }

  try {
    const response = await riderApi(
      "detail",
      { deliveryId },
      { accountId, signal },
    );
    const row = response.deliveries?.[0];

    return row && String(row.id) === id ? mapDelivery(row) : null;
  } catch (failure) {
    if (isDeliveryUnavailable(failure)) return null;
    throw failure;
  }
}
