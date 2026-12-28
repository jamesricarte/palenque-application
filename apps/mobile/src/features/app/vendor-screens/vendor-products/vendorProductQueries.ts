import type { InfiniteData, QueryClient } from "@tanstack/react-query";

import type {
  VendorProduct,
  VendorProductList,
} from "@/src/features/app/vendor-screens/vendor-products/types";

export type ProductCategoryFilter = number | "all";

type ProductCursor = {
  beforeId: number;
  beforeCreatedAt: string;
} | null;

export const vendorProductsKey = (userId: string | null) =>
  ["vendor-products", userId] as const;

export const vendorProductListKey = (
  userId: string | null,
  category: ProductCategoryFilter,
) => [...vendorProductsKey(userId), category] as const;

export const getNextProductCursor = (
  page: VendorProductList,
): ProductCursor | undefined => {
  const lastProduct = page.products.at(-1);

  if (!page.hasMore || !lastProduct) return undefined;

  return { beforeId: lastProduct.id, beforeCreatedAt: lastProduct.created_at };
};

export const invalidateVendorProducts = async (
  queryClient: QueryClient,
  userId: string | null,
) => {
  const queryKey = vendorProductsKey(userId);

  await queryClient.cancelQueries({ queryKey });
  await queryClient.invalidateQueries({ queryKey });
};

export const updateCachedProduct = (
  queryClient: QueryClient,
  userId: string,
  product: VendorProduct,
) => {
  const cachedLists = queryClient.getQueriesData<
    InfiniteData<VendorProductList, ProductCursor>
  >({ queryKey: vendorProductsKey(userId) });

  cachedLists.forEach(([key, data]) => {
    if (!data) return;

    const [, , category] = key;
    const matches = category === "all" || category === product.category;

    queryClient.setQueryData(key, {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        products: page.products.flatMap((listing) =>
          listing.id === product.id ? (matches ? [product] : []) : [listing],
        ),
      })),
    });
  });
};
