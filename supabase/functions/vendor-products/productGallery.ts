import { decodeProductImage, ProductRequestError } from "./validation.ts";

export const prepareProductGallery = async (
  admin: any,
  vendorId: number,
  entries: unknown,
  existingPaths: string[],
) => {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 5)
    throw new ProductRequestError(
      400,
      "Choose between one and five product photos.",
    );

  const paths: string[] = [];
  const uploaded: string[] = [];
  const decoded = entries.map((entry: any) => {
    if (typeof entry?.path === "string") {
      if (!existingPaths.includes(entry.path))
        throw new ProductRequestError(
          400,
          "This product photo is unavailable.",
        );
      return { path: entry.path };
    }
    return { image: decodeProductImage(entry) };
  });

  const cleanup = async () => {
    if (uploaded.length) await admin.storage.from("products").remove(uploaded);
  };

  try {
    for (const entry of decoded) {
      if (entry.path) {
        if (paths.includes(entry.path))
          throw new ProductRequestError(400, "Duplicate product photo.");
        paths.push(entry.path);
      } else if (entry.image) {
        const image = entry.image;
        const path = `product-images/vendor-${vendorId}/${crypto.randomUUID()}.${image.extension}`;
        uploaded.push(path);
        const result = await admin.storage
          .from("products")
          .upload(path, image.bytes, {
            contentType: image.contentType,
            upsert: false,
          });
        if (result.error)
          throw new ProductRequestError(
            503,
            "Unable to upload product photos.",
          );
        paths.push(path);
      }
    }
    return { paths, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
};
