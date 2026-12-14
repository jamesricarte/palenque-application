import type { CheckoutAddress } from "@/src/features/app/checkout/address";

export const formatDeliveryAddressLabel = (address: CheckoutAddress | null) => {
  if (!address) return "No location";

  return (
    [address.barangay, address.city, address.province]
      .map((part) => part?.trim())
      .filter(Boolean)
      .join(", ") || "No location"
  );
};
