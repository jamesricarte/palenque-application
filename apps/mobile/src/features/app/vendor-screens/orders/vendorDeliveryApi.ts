import axios from "axios";

import { supabase } from "@/src/config/supabaseClient";
import { supabaseFunctions } from "@/src/config/supabaseFunctions";

export const requestVendorDelivery = async <Result>(
  payload: Record<string, unknown>,
  signal?: AbortSignal,
) => {
  const session = await supabase.auth.getSession();

  if (!session.data.session) throw new Error("Sign in to manage orders.");

  try {
    const response = await supabaseFunctions.post<Result>("vendor-deliveries", payload, {
      headers: { Authorization: `Bearer ${session.data.session.access_token}` },
      timeout: 20000,
      signal,
    });

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) throw new Error(error.response?.data?.error || "Could not update this order. Try again.");

    throw error;
  }
};
