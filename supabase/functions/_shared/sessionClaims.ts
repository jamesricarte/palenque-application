export function hasAuthenticatedRole(verifiedToken: string) {
  const [, payload] = verifiedToken.split(".");

  if (!payload) return false;

  try {
    const claims = JSON.parse(
      atob(payload.replaceAll("-", "+").replaceAll("_", "/")),
    );

    return claims?.role === "authenticated";
  } catch {
    return false;
  }
}
