import axios, { type AxiosRequestConfig } from "axios";
import * as Crypto from "expo-crypto";

import { supabase } from "@/src/config/supabaseClient";
import { supabaseFunctions } from "@/src/config/supabaseFunctions";
import {
  readPendingProductCleanup,
  savePendingProductCleanup,
  clearPendingProductCleanup,
} from "@/src/features/app/vendor-screens/vendor-products/pendingCleanup";
import type {
  CreateVendorProductInput,
  UpdateVendorProductInput,
  VendorProduct,
  VendorProductDetail,
  VendorProductList,
  VendorProductListOptions,
} from "@/src/features/app/vendor-screens/vendor-products/types";

const getAuthorization = async () => {
  const result = await supabase.auth.getSession();
  const session = result.data.session;

  if (result.error || !session?.access_token)
    throw new Error("Please sign in again to manage your products.");

  return { token: session.access_token, userId: session.user.id };
};

const getClientProduct = (product: VendorProduct): VendorProduct => ({
  ...product,
  imageUrls: (product.image_paths?.length
    ? product.image_paths
    : product.image_path
      ? [product.image_path]
      : []
  ).map(
    (path) =>
      supabase.storage.from("products").getPublicUrl(path).data.publicUrl,
  ),
  imageUrl: product.image_path
    ? supabase.storage.from("products").getPublicUrl(product.image_path).data
        .publicUrl
    : null,
});

const performRequest = async <Result>(
  config: AxiosRequestConfig,
  token: string,
): Promise<Result> => {
  try {
    const response = await supabaseFunctions.request<Result>({
      url: "vendor-products",
      timeout: 45000,
      ...config,
      headers: { ...config.headers, Authorization: `Bearer ${token}` },
    });

    const data = response.data as Result & {
      product?: VendorProduct;
      products?: VendorProduct[];
    };

    return {
      ...data,
      ...(data.product ? { product: getClientProduct(data.product) } : {}),
      ...(Array.isArray(data.products)
        ? { products: data.products.map(getClientProduct) }
        : {}),
    };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401)
      throw new Error("Please sign in again to manage your products.");

    throw error;
  }
};

const completePendingCleanup = async (
  productId: number,
  authorization: { token: string; userId: string },
) => {
  const pending = await readPendingProductCleanup(
    authorization.userId,
    productId,
  );

  if (!pending) return null;

  const result = await performRequest<{
    product: VendorProduct;
    committed: boolean;
  }>(
    {
      method: "PATCH",
      data: { productId, cleanupToken: pending.cleanupToken },
    },
    authorization.token,
  );

  await clearPendingProductCleanup(authorization.userId, productId);

  return { ...result, requestHash: pending.requestHash };
};

export const getVendorProduct = async (productId: number) => {
  const authorization = await getAuthorization();

  return performRequest<VendorProductDetail>(
    { method: "GET", params: { productId } },
    authorization.token,
  );
};

export const listVendorProducts = async (
  options: VendorProductListOptions = {},
  signal?: AbortSignal,
) => {
  const authorization = await getAuthorization();

  return performRequest<VendorProductList>(
    { method: "GET", params: options, signal },
    authorization.token,
  );
};

export const setVendorProductAvailability = async (
  productId: number,
  status: "active" | "disabled",
) => {
  const authorization = await getAuthorization();

  return performRequest<{ product: VendorProduct }>(
    { method: "PATCH", data: { productId, status } },
    authorization.token,
  );
};

export const updateVendorProduct = async (
  input: UpdateVendorProductInput,
): Promise<{ product: VendorProduct }> => {
  const authorization = await getAuthorization();
  const requestHash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    JSON.stringify(input),
  );
  const previousCleanup = await completePendingCleanup(
    input.productId,
    authorization,
  );

  if (previousCleanup?.committed && previousCleanup.requestHash === requestHash)
    return { product: previousCleanup.product };

  try {
    return await performRequest<{ product: VendorProduct }>(
      { method: "PATCH", data: input },
      authorization.token,
    );
  } catch (error) {
    if (
      !axios.isAxiosError(error) ||
      error.response?.data?.code !== "IMAGE_CLEANUP_PENDING" ||
      typeof error.response.data.cleanupToken !== "string"
    )
      throw error;

    await savePendingProductCleanup(authorization.userId, input.productId, {
      cleanupToken: error.response.data.cleanupToken,
      requestHash,
    });

    try {
      const cleanup = await completePendingCleanup(
        input.productId,
        authorization,
      );

      if (cleanup?.committed) return { product: cleanup.product };
    } catch {
      // Keep the signed cleanup request so a later save can safely retry it.
    }

    throw error;
  }
};

export const deleteVendorProduct = async (productId: number) => {
  const authorization = await getAuthorization();

  await completePendingCleanup(productId, authorization);

  return performRequest<{ deleted: true }>(
    { method: "DELETE", data: { productId } },
    authorization.token,
  );
};

export const createVendorProduct = async (
  input: CreateVendorProductInput,
): Promise<{ product: VendorProduct }> => {
  const authorization = await getAuthorization();
  const finishCleanup = async () => {
    const pending = await readPendingProductCleanup(authorization.userId, 0);

    if (!pending) return;

    await performRequest<{ committed: false }>(
      { method: "POST", data: { cleanupToken: pending.cleanupToken } },
      authorization.token,
    );
    await clearPendingProductCleanup(authorization.userId, 0);
  };

  await finishCleanup();

  try {
    return await performRequest<{ product: VendorProduct }>(
      { method: "POST", data: input },
      authorization.token,
    );
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      error.response?.data?.code === "IMAGE_CLEANUP_PENDING" &&
      typeof error.response.data.cleanupToken === "string"
    ) {
      await savePendingProductCleanup(authorization.userId, 0, {
        cleanupToken: error.response.data.cleanupToken,
        requestHash: "creation",
      });

      try {
        await finishCleanup();
      } catch {
        // Preserve cleanup for a later retry if storage remains unavailable.
      }
    }

    throw error;
  }
};
