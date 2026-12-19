import {
  decodeProductImage,
  ProductRequestError,
  validateProductUpdate,
} from "./validation.ts";
import { prepareProductGallery } from "./productGallery.ts";
import { signCleanupToken } from "./cleanupToken.ts";
import { productColumns } from "./constants.ts";

export const createProduct = async (
  admin: any,
  vendorId: number,
  input: Record<string, unknown>,
  options: {
    categories: { id: number }[];
    units: { id: number; name: string }[];
  },
  removeImage: (imagePath: string, vendorId: number) => Promise<void>,
  cleanupSecret: string,
) => {
  if (
    Object.keys(input).some(
      (key) =>
        ![
          "name",
          "description",
          "allowsPortions",
          "category",
          "price",
          "unit",
          "stock",
          "image",
          "images",
        ].includes(key),
    )
  )
    throw new ProductRequestError(
      400,
      "The product contains unsupported fields.",
    );

  const fields = validateProductUpdate(
    { ...input, status: "active" },
    options.categories.map((category) => category.id),
    options.units,
  );
  if (input.images !== undefined) {
    const gallery = await prepareProductGallery(
      admin,
      vendorId,
      input.images,
      [],
    );
    try {
      const result = await admin
        .from("products")
        .insert({
          ...fields,
          vendor_id: vendorId,
          image_path: gallery.paths[0],
          image_paths: gallery.paths,
        })
        .select(productColumns)
        .maybeSingle();
      if (result.error || !result.data)
        throw new ProductRequestError(
          503,
          "Your product could not be saved. Please try again.",
        );
      return { product: result.data, cleanupToken: null };
    } catch (error) {
      await gallery.cleanup();
      throw error;
    }
  }
  const image = decodeProductImage(input.image);
  const imagePath = `product-images/vendor-${vendorId}/${crypto.randomUUID()}.${image.extension}`;

  try {
    const upload = await admin.storage
      .from("products")
      .upload(imagePath, new Blob([image.bytes], { type: image.contentType }), {
        contentType: image.contentType,
        upsert: false,
      });

    if (upload.error)
      throw new ProductRequestError(
        503,
        "The selected image could not be uploaded. Please try again.",
      );

    const result = await admin
      .from("products")
      .insert({
        ...fields,
        vendor_id: vendorId,
        image_path: imagePath,
        image_paths: [imagePath],
      })
      .select(productColumns)
      .maybeSingle();

    if (result.error || !result.data)
      throw new ProductRequestError(
        503,
        "Your product could not be saved. Please try again.",
      );

    return { product: result.data, cleanupToken: null };
  } catch (error) {
    try {
      await removeImage(imagePath, vendorId);
    } catch {
      const cleanupToken = await signCleanupToken(
        { vendorId, productId: 0, imagePath, committed: false },
        cleanupSecret,
      );

      return { product: null, cleanupToken };
    }

    throw error;
  }
};
