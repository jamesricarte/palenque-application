import { supabase } from "@/config/supabase";
import { sendAdminRequest } from "@/services/adminApi";
import type { CountryCallingCode } from "@palenque/shared-types";
import type { Administrator } from "@/types/auth";

export async function fetchCountryCallingCodes(signal: AbortSignal) {
  const response = await sendAdminRequest<{ countries: CountryCallingCode[] }>(
    null,
    { action: "country-codes" },
    signal,
  );

  return response.countries;
}

export function verifyAdminSession(token: string, signal: AbortSignal) {
  return sendAdminRequest<{ admin: Administrator }>(
    token,
    { action: "session" },
    signal,
  );
}

export async function sendLoginCode(phone: string) {
  if (!supabase) throw new Error("The admin connection is not configured.");

  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: false },
  });

  if (error) {
    if (error.status === 429)
      throw new Error("Too many requests. Wait a moment and try again.");
    if (error.status && error.status >= 500)
      throw new Error("We couldn't send a code. Please try again.");
    throw new Error(
      "We couldn't send a code to that number. Check that it belongs to a staff account.",
    );
  }
}

export async function verifyLoginCode(phone: string, token: string) {
  if (!supabase) throw new Error("The admin connection is not configured.");

  const { error } = await supabase.auth.verifyOtp({
    phone,
    token,
    type: "sms",
  });

  if (error) {
    if (error.status === 429)
      throw new Error("Too many requests. Wait a moment and try again.");
    if (error.status && error.status >= 500)
      throw new Error("We couldn't verify the code. Please try again.");
    throw new Error(
      "That code is invalid or has expired. Check the code or request a new one.",
    );
  }
}
