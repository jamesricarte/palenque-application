import { useLocalSearchParams } from "expo-router";

import { useVendorOrders } from "@/src/features/app/vendor-screens/orders/useVendorOrders";

export const useVendorOrderDetails = (accessLoading = false) => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderList = useVendorOrders(id, accessLoading);
  const order = orderList.allOrders.find((item) => item.id === id);

  return { orderList, order };
};
