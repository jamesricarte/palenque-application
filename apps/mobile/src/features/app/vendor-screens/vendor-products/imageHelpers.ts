import type { ProductImage } from "@/src/features/app/vendor-screens/vendor-products/formHelpers";

export const maximumProductImageBytes = 5 * 1024 * 1024;

export const getProductImageContentType = (
  base64: string,
): ProductImage["contentType"] | null => {
  try {
    const header = atob(base64.slice(0, 40));

    if (header.startsWith("\xff\xd8\xff")) return "image/jpeg";
    if (header.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
    if (header.startsWith("RIFF") && header.slice(8, 12) === "WEBP")
      return "image/webp";
  } catch {
    return null;
  }

  return null;
};

export const getProductImageByteLength = (base64: string) =>
  Math.floor((base64.length * 3) / 4) -
  (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0);
