import { ProductRequestError } from "./validation.ts";

export type CleanupClaim = {
  vendorId: number;
  productId: number;
  imagePath: string;
  committed: boolean;
};
const encoder = new TextEncoder();
const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const decodeBase64Url = (value: string) =>
  Uint8Array.from(
    atob(value.replaceAll("-", "+").replaceAll("_", "/")),
    (character) => character.charCodeAt(0),
  );
const getKey = (secret: string) =>
  crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );

export const signCleanupToken = async (claim: CleanupClaim, secret: string) => {
  const payload = base64Url(encoder.encode(JSON.stringify(claim)));
  const signature = await crypto.subtle.sign(
    "HMAC",
    await getKey(secret),
    encoder.encode(payload),
  );

  return `${payload}.${base64Url(new Uint8Array(signature))}`;
};

export const verifyCleanupToken = async (
  token: unknown,
  secret: string,
  vendorId: number,
  productId: number,
): Promise<CleanupClaim> => {
  try {
    if (typeof token !== "string" || token.length > 4096) throw new Error();

    const [payload, signature, extra] = token.split(".");

    if (
      !payload ||
      !signature ||
      extra ||
      !(await crypto.subtle.verify(
        "HMAC",
        await getKey(secret),
        decodeBase64Url(signature),
        encoder.encode(payload),
      ))
    )
      throw new Error();

    const claim = JSON.parse(
      new TextDecoder().decode(decodeBase64Url(payload)),
    );

    if (
      claim.vendorId !== vendorId ||
      claim.productId !== productId ||
      typeof claim.imagePath !== "string" ||
      typeof claim.committed !== "boolean"
    )
      throw new Error();

    return claim;
  } catch {
    throw new ProductRequestError(
      400,
      "The image cleanup request is invalid.",
      "INVALID_CLEANUP_TOKEN",
    );
  }
};
