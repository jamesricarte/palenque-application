import { router } from "expo-router";

import { getPickupWindowLabel } from "@/src/features/app/checkout/pickupWindows";
import { formatPickupDate } from "@/src/features/app/orders/orderPresentation";

import { useOrderDetails } from "@/src/features/app/orders/useOrderDetails";

export const useOrderConfirmation = () => {
  const details = useOrderDetails();
  const order = details.orderDetails;
  const isPickup = order?.fulfillment === "pickup";
  const vendorName =
    order?.vendorNameSnapshot ??
    order?.vendorGroups.map((vendor) => vendor.vendorName).join(", ");
  const location = isPickup
    ? order?.pickupMarketName
    : [order?.deliveryAddress?.streetAddress, order?.deliveryAddress?.locality]
        .filter(Boolean)
        .join(", ");

  return {
    loading: details.loading,
    errorMessage: details.errorMessage,
    order,
    vendorName,
    isPickup,
    location,
    pickupWindow: order?.pickupWindow ? getPickupWindowLabel(order.pickupWindow) : null,
    pickupDate: order?.pickupDate ? formatPickupDate(order.pickupDate) : null,
    retry: details.refetchOrderDetails,
    viewOrder: () => {
      if (!order) return;

      router.replace({
        pathname: "/(app)/orders/[orderId]",
        params: { orderId: order.id },
      });
    },
    continueShopping: () => router.dismissTo("/(app)/(consumer-tabs)/home"),
  };
};
