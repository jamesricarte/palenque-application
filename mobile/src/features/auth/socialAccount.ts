import type { Session, User } from "@supabase/supabase-js";

export type SocialProvider = "google" | "facebook";

function readSessionClaims(session: Session | null) {
  const payload = session?.access_token?.split(".")[1];
  if (!payload) return null;

  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");

    return JSON.parse(atob(padded)) as {
      role?: string;
      amr?: { method?: string }[];
    } | null;
  } catch {
    return null;
  }
}

export function hasPendingPhoneRole(session: Session | null) {
  return readSessionClaims(session)?.role === "palenque_phone_pending";
}

export function needsSocialPhoneVerification(session: Session | null) {
  if (!session?.access_token) return false;

  const claims = readSessionClaims(session);

  return (
    !claims ||
    claims.role === "palenque_phone_pending" ||
    (Array.isArray(claims.amr) &&
      claims.amr.some((reference) => reference?.method === "oauth"))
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

export function getSocialProfile(user: User | undefined) {
  const metadata = user?.user_metadata;
  const clean = (value: unknown) =>
    typeof value === "string" ? value.trim() : "";
  const name = clean(metadata?.full_name) || clean(metadata?.name);
  const [givenName = "", ...familyNames] = name.split(/\s+/);

  return {
    firstName:
      clean(metadata?.given_name) || clean(metadata?.first_name) || givenName,
    lastName:
      clean(metadata?.family_name) ||
      clean(metadata?.last_name) ||
      familyNames.join(" "),
    email: clean(user?.email),
  };
}
