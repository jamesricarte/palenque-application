import axios from "axios";
import { supabaseConfig } from "@/config/supabase";

const client = axios.create({ timeout: 15_000 });

export class AdminApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

export async function sendAdminRequest<Result>(
  token: string | null,
  payload: object,
  signal?: AbortSignal,
) {
  if (!supabaseConfig) {
    throw new AdminApiError("The admin connection is not configured.");
  }

  try {
    const response = await client.post<Result>(
      `${supabaseConfig.url}/functions/v1/admin-vendor-applications`,
      payload,
      {
        headers: {
          apikey: supabaseConfig.publishableKey,
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        signal,
      },
    );

    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) throw error;

    if (axios.isAxiosError<{ message?: string }>(error)) {
      const status = error.response?.status;
      const message = error.response?.data?.message;
      let messageFallback =
        "The request could not be completed. Please try again.";

      if (!status)
        messageFallback =
          "Couldn't reach Palenque. Check your connection and try again.";
      if (status === 401)
        messageFallback = "Your session expired. Log in again to continue.";
      if (status === 403)
        messageFallback = "This account does not have admin access.";

      throw new AdminApiError(
        typeof message === "string" ? message : messageFallback,
        status,
      );
    }

    throw error;
  }
}
