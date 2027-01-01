import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";

import { consumerOrderDetailKey } from "@/src/features/app/consumer-tabs/orders/orderQueries";
import { fetchOrderDetails } from "@/src/features/app/orders/orderDetailsQuery";
import { useAuth } from "@/src/hooks/useAuth";
import { useScreenFocus } from "@/src/hooks/useScreenFocus";

const getOrderIdParam = (value?: string | string[]) => {
  if (Array.isArray(value)) return value[0] ?? "";

  return value ?? "";
};

export const useOrderDetails = () => {
  const { orderId } = useLocalSearchParams<{ orderId?: string | string[] }>();
  const auth = useAuth();
  const focused = useScreenFocus();
  const userId = auth.session?.user.id ?? null;
  const normalizedOrderId = getOrderIdParam(orderId);
  const orderDetailsQuery = useQuery({
    queryKey: consumerOrderDetailKey(userId, normalizedOrderId),
    queryFn: ({ signal }) =>
      userId && normalizedOrderId
        ? fetchOrderDetails(userId, normalizedOrderId, signal)
        : null,
    enabled: focused && !auth.isLoading && Boolean(userId && normalizedOrderId),
    retry: false,
  });
  const order = orderDetailsQuery.data;
  const deliveryAddress = order?.deliveryAddress
    ? {
        ...order.deliveryAddress,
        fullName:
          `${auth.user?.first_name ?? ""} ${auth.user?.last_name ?? ""}`.trim() ||
          "Recipient",
        phone: auth.user?.phone ?? "No phone number",
      }
    : null;

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/(app)/(consumer-tabs)/orders");
  }, []);

  return {
    orderId: normalizedOrderId,
    orderDetails: order ? { ...order, deliveryAddress } : null,
    loading:
      auth.isLoading ||
      (Boolean(userId && normalizedOrderId) && orderDetailsQuery.isPending),
    errorMessage: orderDetailsQuery.error?.message ?? (order ? "" : "Order not found."),
    handleBack,
    refetchOrderDetails: () => orderDetailsQuery.refetch(),
  };
};
