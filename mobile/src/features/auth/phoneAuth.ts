import type { User } from "@supabase/supabase-js";
import { supabase } from "@/src/config/supabaseClient";

export type PhoneAuthIntent = "login" | "register";

export const OTP_LENGTH = 6;
export const OTP_RESEND_DELAY = 120_000;
export const CONSUMER_HOME_ROUTE = "/(app)/(consumer-tabs)/home";

export function isE164Phone(phone: unknown): phone is string {
  return typeof phone === "string" && /^\+[1-9]\d{6,14}$/.test(phone);
}

export function buildPhoneNumber(value: string, callingCode: string) {
  const compact = value.trim().replace(/[\s()-]/g, "");

  if (callingCode === "+63") {
    const national = compact.match(/^(?:\+?63|0)?(9\d{9})$/)?.[1];
    return national ? callingCode + national : null;
  }

  const phone = compact.startsWith("+") ? compact : callingCode + compact;

  return isE164Phone(phone) && phone.startsWith(callingCode) ? phone : null;
}

export function getAccountPhone(user: User | undefined) {
  if (!user?.phone) return null;

  const phone = user.phone.startsWith("+") ? user.phone : "+" + user.phone;

  return isE164Phone(phone) ? phone : null;
}

export function getVerifiedPhone(user: User | undefined) {
  return user?.phone_confirmed_at ? getAccountPhone(user) : null;
}

export function hasCompleteProfile(
  profile: { first_name: string | null; last_name: string | null } | null,
) {
  return Boolean(profile?.first_name?.trim() && profile.last_name?.trim());
}

export async function requestPhoneOtp(phone: string, intent: PhoneAuthIntent) {
  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: { channel: "sms", shouldCreateUser: intent === "register" },
  });

  if (!error) return;

  if (
    intent === "login" &&
    ["otp_disabled", "user_not_found"].includes(error.code ?? "")
  ) {
    throw new Error(
      "No account was found for this number. Register to get started.",
    );
  }

  throw error;
}

export async function requestSocialRegistrationOtp(
  phone: string,
  accountId: string,
) {
  const { data, error: sessionError } = await supabase.auth.getSession();

  if (
    sessionError ||
    data.session?.user.id !== accountId ||
    getVerifiedPhone(data.session.user)
  ) {
    throw new Error(
      "Your account changed. Sign in again to verify your number.",
    );
  }

  if (getAccountPhone(data.session.user) === phone) {
    await requestPhoneOtp(phone, "login");
    return;
  }

  const { error } = await supabase.auth.updateUser({ phone });

  if (["phone_exists", "user_already_exists"].includes(error?.code ?? "")) {
    throw new Error(
      "This number already has an account. Sign in with your mobile number.",
    );
  }

  if (error) throw error;
}
