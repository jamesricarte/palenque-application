import { useContext } from "react";

import { SelectedDeliveryAddressContext } from "@/src/providers/SelectedDeliveryAddressProvider";

export const useSelectedDeliveryAddress = () => {
  const context = useContext(SelectedDeliveryAddressContext);

  if (!context) {
    throw new Error("Selected delivery address provider is unavailable.");
  }

  return context;
};
