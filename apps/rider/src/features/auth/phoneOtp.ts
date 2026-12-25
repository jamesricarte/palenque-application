import { supabase } from "@/src/config/supabaseClient";

export type PhoneOtpIntent = "login" | "register";

type PhoneOtpChallenge = {
  phone: string;
  intent: PhoneOtpIntent;
  resendAt: number;
};

let challenge: PhoneOtpChallenge | null = null;

export function getPhoneOtpChallenge() {
  return challenge;
}

export function clearPhoneOtpChallenge() {
  challenge = null;
}

export async function requestPhoneOtp(phone: string, intent: PhoneOtpIntent) {
  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: intent === "register" },
  });

  if (error) throw error;

  challenge = { phone, intent, resendAt: Date.now() + 120_000 };
  return challenge;
}
