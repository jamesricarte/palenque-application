import {
  ProductRequestError,
  parseProductId,
  validateProductUpdate,
  decodeProductImage,
  validateStoragePath,
} from "./validation.ts";
import { signCleanupToken, verifyCleanupToken } from "./cleanupToken.ts";
import { prepareProductGallery } from "./productGallery.ts";
import { createProduct } from "./createProduct.ts";
import { productColumns } from "./constants.ts";
import { hasAuthenticatedRole } from "../_shared/sessionClaims.ts";

const responseHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const respond = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: responseHeaders });
const requireDatabaseResult = (
  result: any,
  message = "Your product request could not be completed. Please try again.",
) => {
  if (result.error) throw new ProductRequestError(503, message);

  return result.data;
};

export const createVendorProductsHandler = (
  admin: any,
  cleanupSecret: string,
  previousCleanupSecrets: string[] = [],
) => {
  const verifyCleanupTokenWithPreviousSecrets = async (
    token: unknown,
    vendorId: number,
    productId: number,
  ) => {
    for (const secret of [cleanupSecret, ...previousCleanupSecrets]) {
      try {
        return await verifyCleanupToken(token, secret, vendorId, productId);
      } catch {
        continue;
      }
    }

    return await verifyCleanupToken(token, cleanupSecret, vendorId, productId);
  };

  const serializeProduct = (product: any) => ({
    ...product,
    description: product.description ?? null,
    allows_portions: product.allows_portions ?? false,
    category_name: product.categories?.name ?? null,
    unit_name: product.units?.name ?? null,
    imageUrl: product.image_path
      ? admin.storage.from("products").getPublicUrl(product.image_path).data
          .publicUrl
      : null,
  });
  const getOwnedProduct = async (productId: number, vendorId: number) => {
    const product = requireDatabaseResult(
      await admin
        .from("products")
        .select(productColumns)
        .eq("id", productId)
        .eq("vendor_id", vendorId)
        .maybeSingle(),
    );

    if (!product)
      throw new ProductRequestError(
        404,
        "This product could not be found.",
        "PRODUCT_NOT_FOUND",
      );

    return product;
  };
  const getOptions = async () => {
    const results = await Promise.all([
      admin.from("categories").select("id, name").order("name").limit(200),
      admin.from("units").select("id, name").order("name").limit(200),
    ]);

    return {
      categories: requireDatabaseResult(results[0]) ?? [],
      units: requireDatabaseResult(results[1]) ?? [],
    };
  };
  const removeImage = async (imagePath: string, vendorId: number) => {
    validateStoragePath(imagePath, vendorId);

    const references = await Promise.all([
      admin
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("image_path", imagePath)
        .neq("status", "deleted"),
      admin
        .from("products")
        .select("id", { count: "exact", head: true })
        .contains("image_paths", [imagePath])
        .neq("status", "deleted"),
    ]);
    for (const reference of references) {
      requireDatabaseResult(
        reference,
        "Image references could not be checked. Please try again.",
      );
      if (reference.count === null || reference.count === undefined)
        throw new ProductRequestError(
          503,
          "Image references could not be checked. Please try again.",
        );
    }
    if (references.some((reference) => reference.count > 0)) return;

    const result = await admin.storage.from("products").remove([imagePath]);

    if (result.error)
      throw new ProductRequestError(
        503,
        "The product image could not be removed. Please try again.",
      );
  };

  return async (request: Request) => {
    if (request.method === "OPTIONS") return respond({ ok: true });
    if (!["GET", "POST", "PATCH", "DELETE"].includes(request.method))
      return respond({ error: "Method not allowed." }, 405);

    try {
      const bearerToken = request.headers
        .get("authorization")
        ?.match(/^Bearer\s+(\S+)$/i)?.[1];

      if (!bearerToken)
        throw new ProductRequestError(
          401,
          "Please sign in again to manage your products.",
          "SIGN_IN_REQUIRED",
        );

      const authResult = await admin.auth.getUser(bearerToken);

      if (
        authResult.error ||
        !authResult.data?.user ||
        !hasAuthenticatedRole(bearerToken)
      )
        throw new ProductRequestError(
          401,
          "Please sign in again to manage your products.",
          "SIGN_IN_REQUIRED",
        );

      const userId = authResult.data.user.id;
      const [accessResult, vendorResult] = await Promise.all([
        admin.rpc("has_mobile_role", {
          actor_id: userId,
          required_role: "vendor",
        }),
        admin
          .from("vendors")
          .select("id, vendor_status")
          .eq("user_id", userId)
          .maybeSingle(),
      ]);
      const hasAccess = requireDatabaseResult(accessResult);
      const vendor = requireDatabaseResult(vendorResult);

      if (
        hasAccess !== true ||
        !vendor ||
        vendor.vendor_status !== "approved"
      ) {
        throw new ProductRequestError(
          403,
          "An active, approved vendor account is required.",
          "VENDOR_ACCESS_REQUIRED",
        );
      }

      const url = new URL(request.url);

      if (request.method === "GET") {
        const options = await getOptions();

        if (url.searchParams.has("productId")) {
          const product = await getOwnedProduct(
            parseProductId(url.searchParams.get("productId")),
            vendor.id,
          );

          return respond({ product: serializeProduct(product), ...options });
        }

        const offset = Number(url.searchParams.get("offset") ?? 0);
        const limit = Number(url.searchParams.get("limit") ?? 20);
        const categoryParameter = url.searchParams.get("category");
        const category =
          categoryParameter === null ? null : parseProductId(categoryParameter);
        const beforeCreatedAt = url.searchParams.get("beforeCreatedAt");
        const beforeIdParameter = url.searchParams.get("beforeId");
        const beforeId = beforeIdParameter === null
          ? null
          : parseProductId(beforeIdParameter);

        if (
          !Number.isSafeInteger(offset) ||
          offset < 0 ||
          offset > 1000000 ||
          !Number.isSafeInteger(limit) ||
          limit < 1 ||
          limit > 50 ||
          (beforeIdParameter !== null && beforeId === null) ||
          (beforeId === null) !== (beforeCreatedAt === null) ||
          (beforeCreatedAt !== null &&
            (offset !== 0 ||
              !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(beforeCreatedAt) ||
              !Number.isFinite(Date.parse(beforeCreatedAt))))
        ) {
          throw new ProductRequestError(400, "Choose a valid product page.");
        }
        if (
          category &&
          !options.categories.some((option: any) => option.id === category)
        )
          throw new ProductRequestError(
            400,
            "Choose an available product category.",
          );

        let query = admin
          .from("products")
          .select(productColumns)
          .eq("vendor_id", vendor.id)
          .neq("status", "deleted");

        if (category) query = query.eq("category", category);
        if (beforeCreatedAt !== null && beforeId !== null) {
          query = query.or(
            `created_at.lt.${beforeCreatedAt},and(created_at.eq.${beforeCreatedAt},id.lt.${beforeId})`,
          );
        }

        const products =
          requireDatabaseResult(
            await query
              .order("created_at", { ascending: false })
              .order("id", { ascending: false })
              .range(offset, offset + limit),
          ) ?? [];

        return respond({
          products: products.slice(0, limit).map(serializeProduct),
          hasMore: products.length > limit,
          ...options,
        });
      }

      const declaredLength = Number(request.headers.get("content-length") ?? 0);

      if (declaredLength > 36 * 1024 * 1024)
        throw new ProductRequestError(
          413,
          "This upload is too large. Choose an image up to 5 MB.",
        );

      const bodyText = await request.text();

      if (bodyText.length > 36 * 1024 * 1024)
        throw new ProductRequestError(
          413,
          "This upload is too large. Choose an image up to 5 MB.",
        );

      let input: Record<string, unknown>;

      try {
        input = JSON.parse(bodyText);

        if (!input || typeof input !== "object" || Array.isArray(input))
          throw new Error();
      } catch {
        throw new ProductRequestError(400, "Enter valid product details.");
      }

      if (request.method === "POST") {
        if (input.cleanupToken !== undefined) {
          if (Object.keys(input).some((key) => key !== "cleanupToken"))
            throw new ProductRequestError(
              400,
              "The cleanup request contains unsupported fields.",
            );

          const claim = await verifyCleanupTokenWithPreviousSecrets(
            input.cleanupToken,
            vendor.id,
            0,
          );

          await removeImage(claim.imagePath, vendor.id);

          return respond({ committed: false });
        }

        const options = await getOptions();
        const result = await createProduct(
          admin,
          vendor.id,
          input,
          options,
          removeImage,
          cleanupSecret,
        );

        if (result.cleanupToken)
          return respond(
            {
              error:
                "The product was not saved. Retry saving to finish image cleanup and try again.",
              code: "IMAGE_CLEANUP_PENDING",
              cleanupToken: result.cleanupToken,
            },
            503,
          );

        return respond({ product: serializeProduct(result.product) }, 201);
      }

      const productId = parseProductId(input.productId);
      const product = await getOwnedProduct(productId, vendor.id);

      if (request.method === "PATCH" && input.cleanupToken !== undefined) {
        if (
          Object.keys(input).some(
            (key) => !["productId", "cleanupToken"].includes(key),
          )
        )
          throw new ProductRequestError(
            400,
            "The cleanup request contains unsupported fields.",
          );

        const claim = await verifyCleanupTokenWithPreviousSecrets(
          input.cleanupToken,
          vendor.id,
          productId,
        );

        await removeImage(claim.imagePath, vendor.id);

        return respond({
          product: serializeProduct(product),
          committed: claim.committed,
        });
      }

      if (request.method === "DELETE") {
        if (Object.keys(input).some((key) => key !== "productId"))
          throw new ProductRequestError(
            400,
            "The removal request contains unsupported fields.",
          );
        if (product.image_path)
          validateStoragePath(product.image_path, vendor.id);

        let deletedProduct = product;

        if (product.status !== "deleted") {
          deletedProduct = requireDatabaseResult(
            await admin
              .from("products")
              .update({ status: "deleted", stock: 0 })
              .eq("id", productId)
              .eq("vendor_id", vendor.id)
              .eq("status", product.status)
              .select(productColumns)
              .maybeSingle(),
          );

          if (!deletedProduct)
            throw new ProductRequestError(
              409,
              "This product changed. Reload it before trying again.",
              "PRODUCT_CHANGED",
            );
        }

        try {
          requireDatabaseResult(
            await admin.from("cart_items").delete().eq("product_id", productId),
          );

          for (const path of deletedProduct.image_paths?.length
            ? deletedProduct.image_paths
            : deletedProduct.image_path
              ? [deletedProduct.image_path]
              : []) {
            await removeImage(path, vendor.id);
          }
          if (deletedProduct.image_path) {
            requireDatabaseResult(
              await admin
                .from("products")
                .update({ image_path: null, image_paths: [] })
                .eq("id", productId)
                .eq("vendor_id", vendor.id)
                .eq("status", "deleted")
                .eq("image_path", deletedProduct.image_path),
            );
          }
        } catch {
          return respond(
            {
              error:
                "This product is no longer for sale, but removal cleanup is incomplete. Retry removal to finish.",
              code: "DELETE_CLEANUP_PENDING",
              product: serializeProduct(deletedProduct),
            },
            503,
          );
        }

        return respond({ deleted: true });
      }

      if (product.status === "suspended")
        throw new ProductRequestError(
          409,
          "Suspended products are read-only. Contact support for assistance.",
          "PRODUCT_SUSPENDED",
        );

      if (product.status === "deleted")
        throw new ProductRequestError(
          409,
          "This product has been removed and cannot be edited.",
          "PRODUCT_DELETED",
        );

      if (
        Object.keys(input).every((key) => ["productId", "status"].includes(key))
      ) {
        if (input.status !== "active" && input.status !== "disabled") {
          throw new ProductRequestError(
            400,
            "Availability must be active or disabled.",
          );
        }

        const updatedProduct = requireDatabaseResult(
          await admin
            .from("products")
            .update({ status: input.status })
            .eq("id", productId)
            .eq("vendor_id", vendor.id)
            .eq("status", product.status)
            .select(productColumns)
            .maybeSingle(),
        );

        if (!updatedProduct) {
          throw new ProductRequestError(
            409,
            "This product changed. Reload it before trying again.",
            "PRODUCT_CHANGED",
          );
        }

        return respond({ product: serializeProduct(updatedProduct) });
      }

      const options = await getOptions();
      const { stock, ...fields } = validateProductUpdate(
        input,
        options.categories.map((category: any) => category.id),
        options.units,
        product.allows_portions,
      );
      const updatesStock =
        input.expectedStock === undefined ||
        stock !== input.expectedStock ||
        fields.unit !== product.unit;
      if (input.images !== undefined) {
        const oldPaths: string[] = product.image_paths?.length
          ? product.image_paths
          : product.image_path
            ? [product.image_path]
            : [];
        const gallery = await prepareProductGallery(
          admin,
          vendor.id,
          input.images,
          oldPaths,
        );
        let updated;
        try {
          let query = admin
            .from("products")
            .update({
              ...fields,
              ...(updatesStock ? { stock } : {}),
              image_path: gallery.paths[0],
              image_paths: gallery.paths,
            })
            .eq("id", productId)
            .eq("vendor_id", vendor.id)
            .eq("status", product.status)
            .eq("unit", product.unit);
          if (updatesStock)
            query = query.eq("stock", input.expectedStock ?? product.stock);
          query = product.image_paths
            ? query.eq(
                "image_paths",
                `{${product.image_paths.map((path: string) => JSON.stringify(path)).join(",")}}`,
              )
            : query.is("image_paths", null);
          updated = requireDatabaseResult(
            await query.select(productColumns).maybeSingle(),
          );
          if (!updated)
            throw new ProductRequestError(
              409,
              "This product changed. Reload it before trying again.",
            );
        } catch (error) {
          await gallery.cleanup();
          throw error;
        }
        for (const path of oldPaths.filter(
          (path) => !gallery.paths.includes(path),
        ))
          await removeImage(path, vendor.id);
        return respond({ product: serializeProduct(updated) });
      }
      let newImagePath: string | null = null;

      if (input.image !== undefined) {
        if (product.image_path)
          validateStoragePath(product.image_path, vendor.id);

        const image = decodeProductImage(input.image);

        newImagePath = `product-images/vendor-${vendor.id}/${crypto.randomUUID()}.${image.extension}`;

        const upload = await admin.storage
          .from("products")
          .upload(newImagePath, image.bytes, {
            contentType: image.contentType,
            upsert: false,
          });

        if (upload.error) {
          try {
            await removeImage(newImagePath, vendor.id);
          } catch {
            const cleanupToken = await signCleanupToken(
              {
                vendorId: vendor.id,
                productId,
                imagePath: newImagePath,
                committed: false,
              },
              cleanupSecret,
            );

            return respond(
              {
                error:
                  "The image upload was not completed. Retry saving to finish image cleanup and try again.",
                code: "IMAGE_CLEANUP_PENDING",
                cleanupToken,
                product: serializeProduct(product),
              },
              503,
            );
          }

          throw new ProductRequestError(
            503,
            "The selected image could not be uploaded. Please try again.",
          );
        }
      }

      let updatedProduct;

      try {
        let update = admin
          .from("products")
          .update({
            ...fields,
            ...(updatesStock ? { stock } : {}),
            ...(newImagePath
              ? {
                  image_path: newImagePath,
                  image_paths: [
                    newImagePath,
                    ...(product.image_paths ?? []).slice(1),
                  ],
                }
              : {}),
          })
          .eq("id", productId)
          .eq("vendor_id", vendor.id)
          .eq("status", product.status)
          .eq("unit", product.unit);

        if (updatesStock)
          update = update.eq("stock", input.expectedStock ?? product.stock);

        update = product.image_path
          ? update.eq("image_path", product.image_path)
          : update.is("image_path", null);
        updatedProduct = requireDatabaseResult(
          await update.select(productColumns).maybeSingle(),
        );

        if (!updatedProduct)
          throw new ProductRequestError(
            409,
            "This product changed. Reload it before trying again.",
            "PRODUCT_CHANGED",
          );
      } catch (error) {
        if (newImagePath) {
          try {
            await removeImage(newImagePath, vendor.id);
          } catch {
            const cleanupToken = await signCleanupToken(
              {
                vendorId: vendor.id,
                productId,
                imagePath: newImagePath,
                committed: false,
              },
              cleanupSecret,
            );

            return respond(
              {
                error:
                  "Changes were not saved. Retry saving to finish image cleanup and try again.",
                code: "IMAGE_CLEANUP_PENDING",
                cleanupToken,
                product: serializeProduct(product),
              },
              503,
            );
          }
        }

        throw error;
      }

      if (newImagePath && product.image_path) {
        try {
          await removeImage(product.image_path, vendor.id);
        } catch {
          const cleanupToken = await signCleanupToken(
            {
              vendorId: vendor.id,
              productId,
              imagePath: product.image_path,
              committed: true,
            },
            cleanupSecret,
          );

          return respond(
            {
              error:
                "Changes were saved, but the previous image could not be removed. Retry saving to finish cleanup.",
              code: "IMAGE_CLEANUP_PENDING",
              cleanupToken,
              product: serializeProduct(updatedProduct),
            },
            503,
          );
        }
      }

      return respond({ product: serializeProduct(updatedProduct) });
    } catch (error) {
      if (error instanceof ProductRequestError)
        return respond(
          { error: error.message, code: error.code },
          error.status,
        );

      console.error("Vendor product operation failed", error);

      return respond(
        {
          error:
            "Your product request could not be completed. Please try again.",
        },
        503,
      );
    }
  };
};
