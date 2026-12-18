import axios from "axios";

import { supabase } from "@/src/config/supabaseClient";
import { supabaseConfig } from "@/src/config/supabaseConfig";
import type {
  AddressCoordinate,
  AddressFormFields,
} from "@/src/features/app/addresses/formTypes";
import type { AddressFields } from "@/src/features/app/checkout/address";

export type DefaultDeliveryAddress = AddressFields & { id: number };

type SaveAddressInput = {
  addressId?: number;
  fields: AddressFormFields;
  coordinate: AddressCoordinate | null;
  typeId: number;
  isDefault: boolean;
  confirmedDefaultAddressId?: number | null;
};

type SaveAddressResult =
  | { status: "saved"; id: number }
  | { status: "default_conflict"; defaultAddress: DefaultDeliveryAddress };

export class DefaultAddressConflictError extends Error {
  constructor(public defaultAddress: DefaultDeliveryAddress) {
    super("You already have a default delivery address.");
  }
}

export const saveConsumerAddress = async (input: SaveAddressInput) => {
  const authentication = await supabase.auth.getSession();
  const accessToken = authentication.data.session?.access_token;

  if (authentication.error || !accessToken)
    throw new Error("Sign in again to save your address.");

  try {
    const response = await axios.post<SaveAddressResult>(
      `${supabaseConfig.url}/rest/v1/rpc/save_consumer_address`,
      {
        requested_address_id: input.addressId ?? null,
        confirmed_default_address_id: input.confirmedDefaultAddressId ?? null,
        address_data: {
          ...input.fields,
          address_type_id: input.typeId,
          coordinates: input.coordinate ?? {},
          is_default: input.isDefault,
        },
      },
      {
        headers: {
          apikey: supabaseConfig.publishableKey,
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      },
    );

    if (response.data.status === "default_conflict")
      throw new DefaultAddressConflictError(response.data.defaultAddress);

    if (!Number.isSafeInteger(response.data.id) || response.data.id <= 0)
      throw new Error();

    return { id: response.data.id };
  } catch (error) {
    if (error instanceof DefaultAddressConflictError) throw error;
    if (axios.isAxiosError(error) && error.response?.status === 401)
      throw new Error("Sign in again to save your address.");

    throw new Error("This address could not be saved. Please try again.");
  }
};
