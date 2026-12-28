import { useRef, useState } from "react";
import { router } from "expo-router";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";
import { useScreenFocus } from "@/src/hooks/useScreenFocus";
import { useVendorOrderCount } from "@/src/hooks/useVendorOrderCount";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";
import {
  listVendorProducts,
  setVendorProductAvailability,
} from "@/src/features/app/vendor-screens/vendor-products/api";
import type { VendorProduct } from "@/src/features/app/vendor-screens/vendor-products/types";
import {
  getNextProductCursor,
  invalidateVendorProducts,
  updateCachedProduct,
  vendorProductListKey,
  vendorProductsKey,
  type ProductCategoryFilter,
} from "@/src/features/app/vendor-screens/vendor-products/vendorProductQueries";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

const pageSize = 20;

export const useProducts = () => {
  const auth = useAuth();
  const orders = useVendorOrderCount();
  const queryClient = useQueryClient();
  const isFocused = useScreenFocus();
  const userId = auth.session?.user.id ?? null;
  const pendingUpdates = useRef(new Set<number>());

  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategoryFilter>("all");
  const [updatingIds, setUpdatingIds] = useState<number[]>([]);
  const [actionError, setActionError] = useState("");

  const canLoad = Boolean(userId) && !auth.isLoading;
  const categoryQuery = useQuery({
    queryKey: ["vendor-product-categories"],
    queryFn: async ({ signal }) => {
      const result = await supabase
        .from("categories")
        .select("id, name")
        .order("name")
        .limit(200)
        .abortSignal(signal);

      if (result.error) throw result.error;

      return result.data;
    },
    enabled: isFocused && canLoad,
    staleTime: 10 * 60_000,
  });

  const productQuery = useInfiniteQuery({
    queryKey: vendorProductListKey(userId, selectedCategory),
    queryFn: ({ pageParam, signal }) =>
      listVendorProducts(
        {
          ...(selectedCategory === "all" ? {} : { category: selectedCategory }),
          ...pageParam,
          limit: pageSize,
        },
        signal,
      ),
    initialPageParam: null as ReturnType<typeof getNextProductCursor>,
    getNextPageParam: getNextProductCursor,
    enabled: isFocused && canLoad,
    staleTime: 45_000,
    gcTime: 10 * 60_000,
  });

  const loading = auth.isLoading || (canLoad && productQuery.isPending);
  const canRefresh = canLoad && !loading && updatingIds.length === 0;
  const loadError = productQuery.error
    ? getErrorMessage(
        productQuery.error,
        "Unable to load your products. Please try again.",
      )
    : categoryQuery.isError
      ? "Unable to load product categories. Please try again."
      : "";

  const refresh = usePullToRefresh(async () => {
    if (pendingUpdates.current.size > 0) return;

    setActionError("");
    await Promise.all([
      productQuery.refetch(),
      orders.fetchOrderCount(),
      ...(categoryQuery.isError ? [categoryQuery.refetch()] : []),
    ]);
  }, canRefresh);

  const handleSelectCategory = (category: ProductCategoryFilter) => {
    if (category === selectedCategory) return;

    setActionError("");
    void queryClient.invalidateQueries({
      queryKey: vendorProductListKey(userId, category),
      exact: true,
      refetchType: "none",
    });
    setSelectedCategory(category);
  };

  const handleLoadMore = () => {
    if (!productQuery.hasNextPage || productQuery.isFetching) return;

    void productQuery.fetchNextPage({ cancelRefetch: false });
  };

  const toggleAvailability = async (product: VendorProduct) => {
    if (
      !userId ||
      pendingUpdates.current.has(product.id) ||
      product.status === "suspended"
    )
      return;

    pendingUpdates.current.add(product.id);
    setUpdatingIds([...pendingUpdates.current]);
    setActionError("");

    try {
      const response = await setVendorProductAvailability(
        product.id,
        product.status === "active" ? "disabled" : "active",
      );

      await queryClient.cancelQueries({
        queryKey: vendorProductsKey(userId),
      });
      updateCachedProduct(queryClient, userId, response.product);
      await invalidateVendorProducts(queryClient, userId);
    } catch (failure) {
      setActionError(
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
    filterScope: userId,
    orderCount: orders.orderCount,
    products: productQuery.data?.pages.flatMap((page) => page.products) ?? [],
    categories:
      categoryQuery.data ?? productQuery.data?.pages[0]?.categories ?? [],
    selectedCategory,
    loading,
    listLoaded: productQuery.data !== undefined,
    canRefresh,
    refreshing: refresh.refreshing,
    loadingMore: productQuery.isFetchingNextPage,
    hasMore: productQuery.hasNextPage,
    moreError: productQuery.isFetchNextPageError,
    error: actionError || loadError,
    updatingIds,
    handleSelectCategory,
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
