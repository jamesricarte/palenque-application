export type AddressFields = {
  street_address: string;
  barangay: string;
  city: string;
  province: string;
  postal_code: string | null;
};

export type CheckoutAddress = AddressFields & {
  id: number;
  is_default: boolean;
  address_types: { display_name: string } | null;
};

export const checkoutAddressColumns =
  "id, street_address, barangay, city, province, postal_code, is_default, address_types(display_name)";

export const formatAddress = (address: Partial<AddressFields>) =>
  [
    address.street_address,
    address.barangay,
    address.city,
    address.province,
    address.postal_code,
  ]
    .filter(Boolean)
    .join(", ");
