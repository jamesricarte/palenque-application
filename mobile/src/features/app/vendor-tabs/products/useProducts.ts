import { useCallback, useRef, useState } from "react";
import { router, useFocusEffect, type Href } from "expo-router";

import { useAuth } from "@/src/hooks/useAuth";
import {
  listVendorProducts,
  setVendorProductAvailability,
} from "@/src/features/app/vendor-products/api";
import type { ProductOption, VendorProduct } from "@/src/features/app/vendor-products/types";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

const pageSize = 12;

export const useProducts = () => {
  const auth = useAuth();
  const hasLoaded = useRef(false);
  const requestVersion = useRef(0);
  const pendingUpdates = useRef(new Set<number>());
  const [products, setProducts] = useState<VendorProduct[]>([]);
  const [categories, setCategories] = useState<ProductOption[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | "all">("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [updatingIds, setUpdatingIds] = useState<number[]>([]);

  const fetchProducts = useCallback(
    async (offset = 0) => {
      const requestId = ++requestVersion.current;

      setError("");
      if (offset === 0) setRefreshing(hasLoaded.current);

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
          hasLoaded.current = true;
          setLoading(false);
          setRefreshing(false);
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
      };
    }, [auth.isLoading, fetchProducts]),
  );

  const handleLoadMore = () => {
    if (loadingMore || refreshing || !hasMore) return;

    setLoadingMore(true);
    void fetchProducts(products.length);
  };

  const toggleAvailability = async (product: VendorProduct) => {
    if (
      pendingUpdates.current.has(product.id) ||
      refreshing ||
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
    products,
    categories,
    selectedCategory,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    error,
    updatingIds,
    handleSelectCategory: (category: number | "all") => setSelectedCategory(category),
    handleRefresh: () => void fetchProducts(),
    handleLoadMore,
    toggleAvailability,
    handleOpenProduct: (productId: number) =>
      router.push(`/(app)/vendor-products/${productId}` as Href),
    handleAddProduct: () => router.push("/(app)/products/add-products"),
    handleOpenOrders: () => router.push("/(app)/orders/vendor-orders"),
  };
};
