import type { Session, User } from "@supabase/supabase-js";
import { getVerifiedPhone } from "@/src/features/auth/phoneAuth";

export type SocialProvider = "google" | "facebook";

const pendingPhoneRole = "palenque_phone_pending";

function readSessionRole(session: Session | null) {
  const payload = session?.access_token?.split(".")[1];
  if (!payload) return null;

  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");

    const claims = JSON.parse(atob(padded)) as { role?: unknown } | null;

    return typeof claims?.role === "string" ? claims.role : null;
  } catch {
    return null;
  }
}

export function hasExpectedSocialRole(session: Session | null) {
  const expectedRole = getVerifiedPhone(session?.user)
    ? "authenticated"
    : pendingPhoneRole;

  return readSessionRole(session) === expectedRole;
}

export function needsSocialPhoneVerification(session: Session | null) {
  return Boolean(
    session?.access_token && readSessionRole(session) !== "authenticated",
  );
}

export function hasSocialIdentity(user: User | undefined) {
  const providers = user?.app_metadata?.providers;

  return Boolean(
    user?.identities?.some(
      (identity) =>
        identity.provider === "google" || identity.provider === "facebook",
    ) ||
    (Array.isArray(providers) &&
      providers.some(
        (provider) => provider === "google" || provider === "facebook",
      )),
  );
}
