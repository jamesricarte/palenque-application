export type AddressCoordinate = { latitude: number; longitude: number };

export type AddressFormFields = {
  street_address: string;
  barangay: string;
  city: string;
  province: string;
  postal_code: string;
};

export type AddressTypeOption = {
  id: number;
  code: string;
  display_name: string;
};

export type LocationSuggestion = { placeId: string; description: string };

export type ResolvedAddress = {
  location: AddressCoordinate;
  address: AddressFormFields;
  formattedAddress: string;
};
