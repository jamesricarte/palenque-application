import { router, useLocalSearchParams } from "expo-router";

import { useCart } from "@/src/features/app/cart/useCart";

export const useVendorCart = () => {
  const params = useLocalSearchParams<{ vendorId?: string }>();
  const vendorId =
    typeof params.vendorId === "string" && /^\d+$/.test(params.vendorId)
      ? Number(params.vendorId)
      : 0;
  const cart = useCart(
    Number.isSafeInteger(vendorId) && vendorId > 0 ? vendorId : 0,
  );

  return {
    ...cart,
    handleBack: () => {
      if (router.canGoBack()) router.back();
      else router.replace("/(app)/cart");
    },
  };
};
