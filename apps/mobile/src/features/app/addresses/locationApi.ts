import axios from "axios";

import { supabase } from "@/src/config/supabaseClient";
import { supabaseFunctions } from "@/src/config/supabaseFunctions";
import type {
  AddressCoordinate,
  LocationSuggestion,
  ResolvedAddress,
} from "@/src/features/app/addresses/formTypes";

export class AddressLocationError extends Error {
  constructor(
    message: string,
    public unavailable = false,
  ) {
    super(message);
  }
}

const locationRequest = async <Result>(payload: Record<string, unknown>) => {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session?.access_token)
    throw new Error("Sign in again to select a location.");

  try {
    const response = await supabaseFunctions.post<Result>(
      "address-location",
      payload,
      {
        headers: { Authorization: `Bearer ${data.session.access_token}` },
        timeout: 15000,
      },
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError<{ error?: string }>(error)) {
      if (error.response?.status === 401)
        throw new AddressLocationError("Sign in again to select a location.");
      if (
        error.response?.status === 400 ||
        error.response?.status === 404 ||
        error.response?.status === 422
      )
        throw new AddressLocationError(
          error.response.data.error || "Choose another address or location.",
        );
    }

    throw new AddressLocationError(
      "Address lookup is unavailable. Please try again.",
      true,
    );
  }
};

export const searchAddressLocations = (input: string, sessionToken: string) =>
  locationRequest<{ suggestions: LocationSuggestion[] }>({
    action: "autocomplete",
    input,
    sessionToken,
  });

export const resolveAddressLocation = (placeId: string) =>
  locationRequest<ResolvedAddress>({ action: "resolve", placeId });

export const reverseAddressLocation = (coordinate: AddressCoordinate) =>
  locationRequest<ResolvedAddress>({ action: "reverse", ...coordinate });
