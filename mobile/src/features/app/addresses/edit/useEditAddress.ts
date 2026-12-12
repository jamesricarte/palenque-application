import { useLocalSearchParams } from "expo-router";

import { useAddressForm } from "@/src/features/app/addresses/useAddressForm";

export const useEditAddress = () => {
  const params = useLocalSearchParams<{ addressId?: string }>();
  const addressId =
    typeof params.addressId === "string" && /^\d+$/.test(params.addressId)
      ? Number(params.addressId)
      : 0;

  return useAddressForm(addressId);
};
