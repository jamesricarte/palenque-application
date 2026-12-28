import { useCallback, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";

import { useAuth } from "@/src/hooks/useAuth";
import { useVendorOrderCount } from "@/src/hooks/useVendorOrderCount";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";
import {
  listVendorProducts,
  setVendorProductAvailability,
} from "@/src/features/app/vendor-screens/vendor-products/api";
import type { ProductOption, VendorProduct } from "@/src/features/app/vendor-screens/vendor-products/types";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

const pageSize = 12;

export const useProducts = () => {
  const auth = useAuth();
  const orders = useVendorOrderCount();
  const requestVersion = useRef(0);
  const inFlightOffset = useRef<number | null>(null);
  const pendingUpdates = useRef(new Set<number>());

  const [products, setProducts] = useState<VendorProduct[]>([]);
  const [categories, setCategories] = useState<ProductOption[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | "all">("all");
  const [loading, setLoading] = useState(true);
  const [reloading, setReloading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [updatingIds, setUpdatingIds] = useState<number[]>([]);

  const fetchProducts = useCallback(
    async (offset = 0) => {
      const requestId = ++requestVersion.current;

      inFlightOffset.current = offset;
      setError("");

      if (offset === 0) {
        setReloading(true);
        setLoadingMore(false);
      }

      try {
        if (!auth.session)
          throw new Error(
            "Sign in with your vendor account to manage products.",
          );

        const response = await listVendorProducts({
          ...(selectedCategory === "all" ? {} : { category: selectedCategory }),
          offset,
          limit: pageSize,
        });

        if (requestId !== requestVersion.current) return;

        setProducts((current) =>
          offset === 0
            ? response.products
            : [
                ...new Map(
                  [...current, ...response.products].map((product) => [
                    product.id,
                    product,
                  ]),
                ).values(),
              ],
        );
        setCategories(response.categories);
        setHasMore(response.hasMore);
      } catch (failure) {
        if (requestId === requestVersion.current) {
          setError(
            getErrorMessage(
              failure,
              "Unable to load your products. Please try again.",
            ),
          );
        }
      } finally {
        if (requestId === requestVersion.current) {
          inFlightOffset.current = null;
          setLoading(false);
          setReloading(false);
          setLoadingMore(false);
        }
      }
    },
    [auth.session?.user.id, selectedCategory],
  );

  useFocusEffect(
    useCallback(() => {
      if (!auth.isLoading) void fetchProducts();

      return () => {
        requestVersion.current += 1;
        inFlightOffset.current = null;
      };
    }, [auth.isLoading, fetchProducts]),
  );

  const canRefresh = !auth.isLoading && !loading && updatingIds.length === 0;
  const refresh = usePullToRefresh(async () => {
    if (pendingUpdates.current.size === 0) {
      await Promise.all([fetchProducts(), orders.fetchOrderCount()]);
    }
  }, canRefresh);

  const handleLoadMore = () => {
    if (inFlightOffset.current !== null || !hasMore) return;

    setLoadingMore(true);
    void fetchProducts(products.length);
  };

  const toggleAvailability = async (product: VendorProduct) => {
    if (
      pendingUpdates.current.has(product.id) ||
      inFlightOffset.current === 0 ||
      product.status === "suspended"
    )
      return;

    pendingUpdates.current.add(product.id);
    setUpdatingIds([...pendingUpdates.current]);
    setError("");

    try {
      const response = await setVendorProductAvailability(
        product.id,
        product.status === "active" ? "disabled" : "active",
      );

      setProducts((current) =>
        current.map((currentProduct) =>
          currentProduct.id === product.id ? response.product : currentProduct,
        ),
      );
    } catch (failure) {
      setError(
        getErrorMessage(
          failure,
          "Unable to change availability. Please try again.",
        ),
      );
    } finally {
      pendingUpdates.current.delete(product.id);
      setUpdatingIds([...pendingUpdates.current]);
    }
  };

  return {
    orderCount: orders.orderCount,
    products,
    categories,
    selectedCategory,
    loading,
    canRefresh,
    refreshing: refresh.refreshing,
    reloading,
    loadingMore,
    hasMore,
    error,
    updatingIds,
    handleSelectCategory: (category: number | "all") => setSelectedCategory(category),
    handleRefresh: refresh.handleRefresh,
    handleLoadMore,
    toggleAvailability,
    handleOpenProduct: (productId: number) =>
      router.push({
        pathname: "/(app)/(vendor-screens)/vendor-products/[productId]",
        params: { productId },
      }),
    handleAddProduct: () =>
      router.push("/(app)/(vendor-screens)/products/add-products"),
    handleOpenOrders: () =>
      router.push("/(app)/(vendor-screens)/orders/vendor-orders"),
  };
};
