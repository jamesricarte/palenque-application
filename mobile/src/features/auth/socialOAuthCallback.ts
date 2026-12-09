export function getSocialOAuthFailureMessage(errorCode?: string) {
  if (errorCode === "access_denied") {
    return "Sign-in was cancelled or permission wasn't granted. Try again.";
  }

  if (errorCode === "bad_code_verifier") {
    return "This sign-in attempt no longer matches this device. Start sign-in again.";
  }

  if (
    errorCode === "flow_state_not_found" ||
    errorCode === "flow_state_expired"
  ) {
    return "This sign-in link has expired or was already used. Start sign-in again.";
  }

  return "The provider couldn't complete sign-in. Try again.";
}

export function getSocialOAuthCallbackCode(callbackUrl: string) {
  const url = new URL(callbackUrl);
  const fragment = new URLSearchParams(url.hash.slice(1));
  const errorCode =
    url.searchParams.get("error_code") ||
    fragment.get("error_code") ||
    url.searchParams.get("error") ||
    fragment.get("error");

  if (
    errorCode ||
    url.searchParams.has("error_description") ||
    fragment.has("error_description")
  ) {
    throw new Error(getSocialOAuthFailureMessage(errorCode ?? undefined));
  }

  const codes = url.searchParams.getAll("code");
  const code = codes[0];

  if (codes.length !== 1 || !code) {
    throw new Error("This sign-in link is incomplete. Start sign-in again.");
  }

  return code;
}

export type SocialOAuthCallbackParams = Partial<
  Record<
    "code" | "error" | "error_code" | "error_description",
    string | string[]
  >
>;

export function getSocialOAuthRouteCode(
  params: SocialOAuthCallbackParams,
  linkingUrl: string | null,
) {
  const query = new URLSearchParams();

  (["code", "error", "error_code", "error_description"] as const).forEach(
    (key) => {
      const value = params[key];

      if (Array.isArray(value))
        value.forEach((entry) => query.append(key, entry));
      else if (typeof value === "string") query.set(key, value);
    },
  );

  let callbackUrl = `palenque://auth/callback?${query}`;

  if (linkingUrl && !query.toString()) {
    try {
      const url = new URL(linkingUrl);
      const isCallback =
        url.protocol === "palenque:"
          ? `${url.host}${url.pathname}` === "auth/callback"
          : ["http:", "https:"].includes(url.protocol) &&
            url.pathname === "/auth/callback";

      if (isCallback && !url.searchParams.has("code") && url.hash)
        callbackUrl = linkingUrl;
    } catch {}
  }

  return getSocialOAuthCallbackCode(callbackUrl);
}
