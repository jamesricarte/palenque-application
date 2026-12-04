import { useCallback, useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";

import { supabase } from "@/src/config/supabaseClient";
import { getInitials } from "@/src/utils/getInitials";

type Vendor = {
  name: string;
  initials: string;
  image: string | null;
  description: string;
  market: string;
};
type VendorProduct = {
  id: string;
  name: string;
  price: string;
  image: string | null;
  category: string;
};
const pageSize = 12;

export const useVendorDetails = () => {
  const params = useLocalSearchParams<{ vendorId: string }>();
  const vendorId = Array.isArray(params.vendorId)
    ? params.vendorId[0]
    : params.vendorId;
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [products, setProducts] = useState<VendorProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(false);
  const [moreProductsError, setMoreProductsError] = useState(false);

  const fetchProducts = useCallback(
    async (offset = 0) => {
      const { data, error: fetchError } = await supabase
        .from("products")
        .select("id, name, price, units(name), image_path, categories(name)")
        .eq("vendor_id", vendorId)
        .eq("status", "active")
        .gt("stock", 0)
        .order("id", { ascending: false })
        .range(offset, offset + pageSize);

      if (fetchError) throw fetchError;

      const nextProducts = (data ?? []).slice(0, pageSize).map((product: any) => ({
        id: String(product.id),
        name: product.name,
        category: product.categories?.name ?? "Others",
        price: `₱ ${Number(product.price).toFixed(2)}/${product.units?.name ?? "unit"}`,
        image: product.image_path
          ? supabase.storage.from("products").getPublicUrl(product.image_path)
              .data.publicUrl
          : null,
      }));

      setProducts((current) =>
        offset === 0 ? nextProducts : [...current, ...nextProducts],
      );
      setHasMore((data?.length ?? 0) > pageSize);
    },
    [vendorId],
  );

  const fetchVendor = useCallback(async () => {
    setError(false);

    try {
      const { data, error: fetchError } = await supabase
        .from("vendors")
        .select(
          "id, description, users(first_name, last_name, profile_image_path), markets(name)",
        )
        .eq("id", vendorId)
        .eq("vendor_status", "approved")
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (!data) {
        setVendor(null);
        return;
      }

      const user = data.users as any;
      const market = data.markets as any;
      const firstName = user?.first_name ?? "";
      const lastName = user?.last_name ?? "";

      setVendor({
        name: `${firstName} ${lastName}`.trim() || "Market vendor",
        initials: getInitials(firstName, lastName),
        image: user?.profile_image_path
          ? supabase.storage.from("users").getPublicUrl(user.profile_image_path)
              .data.publicUrl
          : null,
        description: data.description || "Fresh finds from your local market.",
        market: market?.name
          ? `${market.name} Public Market`
          : "Local public market",
      });
      await fetchProducts();
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [fetchProducts, vendorId]);

  const handleLoadMore = useCallback(async () => {
    if (loadingMore) return;

    setLoadingMore(true);
    setMoreProductsError(false);

    try {
      await fetchProducts(products.length);
    } catch {
      setMoreProductsError(true);
    } finally {
      setLoadingMore(false);
    }
  }, [fetchProducts, loadingMore, products.length]);

  useEffect(() => {
    setLoading(true);
    void fetchVendor();
  }, [fetchVendor]);

  return {
    vendor,
    products,
    loading,
    loadingMore,
    hasMore,
    moreProductsError,
    error,
    fetchVendor,
    handleLoadMore,
    handleBack: () => router.back(),
    handleOpenProduct: (productId: string) =>
      router.push(`/(app)/products/${productId}`),
  };
};
