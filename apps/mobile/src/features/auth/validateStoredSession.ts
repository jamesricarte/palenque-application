import axios from "axios";
import { isAuthSessionMissingError, type Session } from "@supabase/supabase-js";
import { supabaseConfig } from "@/src/config/supabaseConfig";

const rejectedSessionCodes = new Set([
  "bad_jwt",
  "jwt_expired",
  "refresh_token_already_used",
  "refresh_token_not_found",
  "session_expired",
  "session_not_found",
  "user_banned",
  "user_not_found",
]);

export function isRejectedSession(error: unknown) {
  if (isAuthSessionMissingError(error)) return true;
  if (typeof error !== "object" || error === null) return false;

  return (
    ("status" in error && error.status === 401) ||
    ("code" in error &&
      typeof error.code === "string" &&
      rejectedSessionCodes.has(error.code))
  );
}

export async function validateStoredSession(session: Session) {
  try {
    const { data } = await axios.get<{ id: string }>(
      supabaseConfig.url + "/auth/v1/user",
      {
        headers: {
          apikey: supabaseConfig.publishableKey,
          Authorization: `Bearer ${session.access_token}`,
          "X-Supabase-Api-Version": "2024-01-01",
        },
        timeout: 12_000,
      },
    );

    return data.id === session.user.id;
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      isRejectedSession({
        status: error.response?.status,
        code: error.response?.data?.error_code ?? error.response?.data?.code,
      })
    ) return false;

    throw error;
  }
}
