import { useLocalSearchParams } from "expo-router";

import { useVendorOrders } from "@/src/features/app/orders/useVendorOrders";

export const useVendorOrderDetails = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderList = useVendorOrders(id);
  const order = orderList.allOrders.find((item) => item.id === id);

  return { orderList, order };
};
