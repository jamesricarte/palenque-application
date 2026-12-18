import type { CheckoutAddress } from "@/src/features/app/checkout/address";

export type SavedAddress = CheckoutAddress & {
  address_type_id: number;
};
