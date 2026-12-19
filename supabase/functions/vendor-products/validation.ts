export class ProductRequestError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = "PRODUCT_REQUEST_FAILED",
  ) {
    super(message);
  }
}

export const parseProductId = (value: unknown) => {
  const productId =
    typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;

  if (
    typeof productId !== "number" ||
    !Number.isSafeInteger(productId) ||
    productId <= 0
  ) {
    throw new ProductRequestError(400, "A valid product ID is required.");
  }

  return productId;
};

export const validateProductUpdate = (
  input: Record<string, unknown>,
  categories: number[],
  units: { id: number; name: string }[],
  currentAllowsPortions = false,
) => {
  if (
    Object.keys(input).some(
      (key) =>
        ![
          "productId",
          "name",
          "description",
          "allowsPortions",
          "category",
          "price",
          "unit",
          "stock",
          "expectedStock",
          "status",
          "image",
          "images",
        ].includes(key),
    )
  ) {
    throw new ProductRequestError(
      400,
      "The update contains unsupported fields.",
    );
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const unit = units.find((option) => option.id === input.unit);

  if (!name || name.length > 120)
    throw new ProductRequestError(
      400,
      "Enter a product name of 1 to 120 characters.",
    );
  if (
    typeof input.category !== "number" ||
    !Number.isSafeInteger(input.category) ||
    input.category <= 0 ||
    !categories.includes(input.category)
  )
    throw new ProductRequestError(400, "Choose an available product category.");
  if (!unit)
    throw new ProductRequestError(400, "Choose an available product unit.");

  const isWeightUnit = /^(?:1?kg|500g)$/.test(
    unit.name.toLowerCase().replace(/\s/g, ""),
  );

  if (
    input.description !== undefined &&
    input.description !== null &&
    (typeof input.description !== "string" ||
      input.description.trim().length > 1000)
  ) {
    throw new ProductRequestError(
      400,
      "Keep the description within 1,000 characters.",
    );
  }
  if (
    input.allowsPortions !== undefined &&
    typeof input.allowsPortions !== "boolean"
  ) {
    throw new ProductRequestError(
      400,
      "Choose whether to allow portion sizes.",
    );
  }
  if (input.allowsPortions === true && !isWeightUnit) {
    throw new ProductRequestError(
      400,
      "Choose a weight unit to allow portion sizes.",
    );
  }
  if (
    typeof input.price !== "number" ||
    !Number.isFinite(input.price) ||
    input.price <= 0 ||
    input.price > 99999999.99 ||
    Math.abs(input.price * 100 - Math.round(input.price * 100)) > 0.00001
  ) {
    throw new ProductRequestError(
      400,
      "Enter a price greater than zero with at most two decimal places.",
    );
  }
  if (
    typeof input.stock !== "number" ||
    !Number.isFinite(input.stock) ||
    input.stock < 0 ||
    input.stock > 2147483647 ||
    (isWeightUnit
      ? Number(input.stock.toFixed(3)) !== input.stock
      : !Number.isInteger(input.stock))
  )
    throw new ProductRequestError(
      400,
      isWeightUnit
        ? "Enter stock from 0 to 2,147,483,647 with up to three decimal places."
        : "Enter a whole stock quantity from 0 to 2,147,483,647.",
    );
  if (
    input.expectedStock !== undefined &&
    (typeof input.expectedStock !== "number" ||
      !Number.isFinite(input.expectedStock) ||
      input.expectedStock < 0)
  ) {
    throw new ProductRequestError(
      400,
      "Reload the product before editing stock.",
    );
  }
  if (input.status !== "active" && input.status !== "disabled")
    throw new ProductRequestError(
      400,
      "Availability must be active or disabled.",
    );

  return {
    name,
    ...(input.description !== undefined
      ? { description: (input.description as string | null)?.trim() || null }
      : {}),
    ...(input.allowsPortions !== undefined
      ? { allows_portions: input.allowsPortions }
      : !isWeightUnit && currentAllowsPortions
        ? { allows_portions: false }
        : {}),
    category: input.category,
    price: input.price,
    unit: unit.id,
    stock: input.stock,
    status: input.status,
  };
};

export const decodeProductImage = (value: unknown) => {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new ProductRequestError(400, "The selected image is invalid.");

  const image = value as Record<string, unknown>;
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };

  if (
    typeof image.contentType !== "string" ||
    !extensions[image.contentType] ||
    typeof image.base64 !== "string" ||
    image.base64.length > 7 * 1024 * 1024
  ) {
    throw new ProductRequestError(
      400,
      "Choose a JPEG, PNG, or WebP image up to 5 MB.",
    );
  }

  let bytes: Uint8Array<ArrayBuffer>;

  try {
    bytes = Uint8Array.from(atob(image.base64), (character) =>
      character.charCodeAt(0),
    );
  } catch {
    throw new ProductRequestError(400, "The selected image could not be read.");
  }

  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = [137, 80, 78, 71, 13, 10, 26, 10].every(
    (value, index) => bytes[index] === value,
  );
  const isWebp =
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  const matchesType =
    image.contentType === "image/jpeg"
      ? isJpeg
      : image.contentType === "image/png"
        ? isPng
        : isWebp;

  if (!matchesType || !bytes.length || bytes.length > 5 * 1024 * 1024)
    throw new ProductRequestError(
      400,
      "Choose a valid JPEG, PNG, or WebP image up to 5 MB.",
    );

  return {
    bytes,
    contentType: image.contentType,
    extension: extensions[image.contentType],
  };
};

export const validateStoragePath = (imagePath: string, vendorId: number) => {
  const prefix = `product-images/vendor-${vendorId}/`;

  if (
    !imagePath.startsWith(prefix) ||
    imagePath.includes("..") ||
    imagePath.includes("\\") ||
    imagePath.slice(prefix.length).length === 0
  ) {
    throw new ProductRequestError(
      409,
      "This product image needs administrator assistance before it can be replaced or removed.",
      "UNSAFE_IMAGE_PATH",
    );
  }
};
