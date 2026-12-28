import { useCallback, useRef, useState } from "react";
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";

import { useAuth } from "@/src/hooks/useAuth";
import { getVendorProduct } from "@/src/features/app/vendor-screens/vendor-products/api";
import type { VendorProduct } from "@/src/features/app/vendor-screens/vendor-products/types";
import {
  formatProductDate,
  formatProductPrice,
  getProductStatusLabel,
} from "@/src/features/app/vendor-screens/vendor-products/formHelpers";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export const useVendorProductDetails = (accessLoading = false) => {
  const auth = useAuth();
  const waitingForAccess = accessLoading || auth.isLoading;
  const params = useLocalSearchParams<{ productId?: string | string[] }>();
  const productId = Number(
    Array.isArray(params.productId) ? params.productId[0] : params.productId,
  );
  const hasLoaded = useRef(false);
  const requestVersion = useRef(0);
  const [product, setProduct] = useState<VendorProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteVisible, setDeleteVisible] = useState(false);

  const fetchProduct = useCallback(async () => {
    if (waitingForAccess) return;

    const requestId = ++requestVersion.current;

    if (!hasLoaded.current) setLoading(true);
    setError("");

    try {
      if (!auth.session)
        throw new Error("Sign in with your vendor account to manage products.");
      if (!Number.isSafeInteger(productId) || productId <= 0)
        throw new Error("This product could not be found.");

      const response = await getVendorProduct(productId);

      if (requestId === requestVersion.current) setProduct(response.product);
    } catch (failure) {
      if (requestId === requestVersion.current) {
        setProduct(null);
        setError(
          getErrorMessage(
            failure,
            "Unable to load this product. Please try again.",
          ),
        );
      }
    } finally {
      if (requestId === requestVersion.current) {
        hasLoaded.current = true;
        setLoading(false);
      }
    }
  }, [auth.session?.user.id, productId, waitingForAccess]);

  useFocusEffect(
    useCallback(() => {
      void fetchProduct();

      return () => {
        requestVersion.current += 1;
      };
    }, [fetchProduct]),
  );

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(app)/(vendor-tabs)/products");
  };

  return {
    product,
    loading: waitingForAccess || loading,
    error,
    deleteVisible: !waitingForAccess && deleteVisible,
    canManage: product?.status === "active" || product?.status === "disabled",
    canDelete: !!product,
    priceLabel: product ? formatProductPrice(product) : "",
    statusLabel: product ? getProductStatusLabel(product) : "",
    createdLabel: product ? formatProductDate(product.created_at) : "",
    fetchProduct,
    handleBack,
    handleEdit: () =>
      router.push({
        pathname: "/(app)/(vendor-screens)/vendor-products/edit/[productId]",
        params: { productId },
      }),
    handleOpenDelete: () => setDeleteVisible(true),
    handleCloseDelete: () => setDeleteVisible(false),
    handleDeleted: () =>
      router.dismissTo("/(app)/(vendor-tabs)/products"),
    handleSignIn: () => router.push("/(auth)/login"),
  };
};
