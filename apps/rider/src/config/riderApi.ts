import axios from "axios";
import { supabase } from "@/src/config/supabaseClient";
import { supabaseConfig } from "@/src/config/supabaseConfig";

export async function riderApi(
  action: string,
  payload: Record<string, unknown> = {},
) {
  const session = await supabase.auth.getSession();
  if (!session.data.session) throw new Error("Please sign in again.");

  try {
    const response = await axios.post(
      supabaseConfig.url + "/functions/v1/rider-deliveries",
      { action, ...payload },
      {
        headers: {
          apikey: supabaseConfig.publishableKey,
          Authorization: "Bearer " + session.data.session.access_token,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw Object.assign(
      new Error(
        axios.isAxiosError(error)
          ? error.response?.data?.error || error.message
          : "Request failed.",
      ),
      {
        status: axios.isAxiosError(error) ? error.response?.status : undefined,
      },
    );
  }
}
