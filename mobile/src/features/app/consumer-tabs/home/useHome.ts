import { useCallback, useEffect, useRef, useState } from "react";
import { router, type Href } from "expo-router";
import * as Location from "expo-location";

import { supabase } from "@/src/config/supabaseClient";
import { supabaseFunctions } from "@/src/config/supabaseFunctions";
import { useAuth } from "@/src/hooks/useAuth";
import { useCartCount } from "@/src/hooks/useCartCount";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";
import { useSnackbar } from "@/src/hooks/useSnackbar";
import { getInitials } from "@/src/utils/getInitials";
import {
  calculateDistanceInKm,
  formatDistance,
  formatLocationLabel,
  isCoordinates,
} from "@/src/features/app/consumer-tabs/home/locationUtils";
import type {
  Coordinates,
  HomeCategory,
  HomeMarket,
  HomeProduct,
  HomeVendor,
} from "@/src/features/app/consumer-tabs/home/homeTypes";

const productPageSize = 12;

type DeviceLocation = {
  coordinates: Coordinates | null;
  label: string;
};

export const useHome = () => {
  const auth = useAuth();
  const cart = useCartCount();
  const snackbar = useSnackbar();
  const hasLoaded = useRef(false);
  const hasHomeData = useRef(false);
  const hasVendorData = useRef(false);
  const homeRequestVersion = useRef(0);
  const locationBindingVersion = useRef(0);
  const vendorsRequestVersion = useRef(0);
  const loadingHomeData = useRef(false);
  const loadingProductsPage = useRef(false);
  const locationRequest = useRef<Promise<DeviceLocation> | null>(null);
  const resolvedDeviceLocation = useRef<DeviceLocation | null>(null);
  const [categories, setCategories] = useState<HomeCategory[]>([]);
  const [popularItems, setPopularItems] = useState<HomeProduct[]>([]);
  const [nearbyMarkets, setNearbyMarkets] = useState<HomeMarket[]>([]);
  const [popularVendors, setPopularVendors] = useState<HomeVendor[]>([]);
  const [deliveryLocation, setDeliveryLocation] = useState(
    "Finding your location…",
  );
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [vendorsError, setVendorsError] = useState(false);
  const [vendorsReady, setVendorsReady] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreProductsError, setMoreProductsError] = useState(false);
  const [hasMoreProducts, setHasMoreProducts] = useState(false);

  const getDeviceLocation = useCallback(() => {
    if (!locationRequest.current) {
      locationRequest.current = (async () => {
        try {
          const permission = await Location.requestForegroundPermissionsAsync();

          if (permission.status !== "granted")
            return { coordinates: null, label: "" };

          const position = await Promise.race([
            Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            }),
            new Promise<null>((resolve) =>
              setTimeout(() => resolve(null), 12000),
            ),
          ]);

          if (!position) return { coordinates: null, label: "" };

          const coordinates = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          let label = "Current location";

          try {
            const addresses = await Location.reverseGeocodeAsync(coordinates);
            const address = addresses[0];

            label =
              formatLocationLabel(
                address?.subregion ?? address?.region,
                address?.city ?? address?.district,
              ) || label;
          } catch {
            // Coordinates remain useful when the geocoder is unavailable.
          }

          return { coordinates, label };
        } catch {
          return { coordinates: null, label: "" };
        }
      })();
    }

    return locationRequest.current;
  }, []);

  const fetchProducts = useCallback(async (offset = 0) => {
    const { data, error } = await supabase
      .from("products")
      .select(
        "id, name, price, units(name), image_path, vendors!inner(vendor_status, users(first_name, last_name, profile_image_path))",
      )
      .eq("status", "active")
      .eq("vendors.vendor_status", "approved")
      .gt("stock", 0)
      .order("id", { ascending: false })
      .range(offset, offset + productPageSize);

    if (error) throw error;

    const products: HomeProduct[] = (data ?? [])
      .slice(0, productPageSize)
      .map((product: any) => {
        const vendor = product.vendors.users;
        const firstName = vendor?.first_name ?? "";
        const lastName = vendor?.last_name ?? "";

        return {
          id: String(product.id),
          name: product.name,
          vendor: `${firstName} ${lastName}`.trim() || "Market vendor",
          vendorInitials: getInitials(firstName, lastName),
          price: `₱ ${Number(product.price).toFixed(2)}/${product.units?.name ?? "unit"}`,
          image: product.image_path
            ? {
                uri: supabase.storage
                  .from("products")
                  .getPublicUrl(product.image_path).data.publicUrl,
              }
            : null,
          vendorAvatar: vendor?.profile_image_path
            ? {
                uri: supabase.storage
                  .from("users")
                  .getPublicUrl(vendor.profile_image_path).data.publicUrl,
              }
            : null,
        };
      });

    return { products, hasMore: (data?.length ?? 0) > productPageSize };
  }, []);

  const fetchPopularVendors = useCallback(async () => {
    const requestVersion = ++vendorsRequestVersion.current;

    try {
      const response = await supabaseFunctions.get("popular-vendors", {
        params: { limit: 10 },
        timeout: 20000,
      });

      if (requestVersion !== vendorsRequestVersion.current) return true;

      setPopularVendors(
        response.data.vendors.map((vendor: any) => ({
          id: String(vendor.id),
          name:
            `${vendor.firstName ?? ""} ${vendor.lastName ?? ""}`.trim() ||
            "Market vendor",
          initials: getInitials(vendor.firstName ?? "", vendor.lastName ?? ""),
          category: vendor.category,
          image: vendor.imagePath
            ? {
                uri: supabase.storage
                  .from("users")
                  .getPublicUrl(vendor.imagePath).data.publicUrl,
              }
            : null,
        })),
      );
      hasVendorData.current = true;
      setVendorsError(false);
      return true;
    } catch {
      if (requestVersion !== vendorsRequestVersion.current) return true;

      if (!hasVendorData.current) setVendorsError(true);
      return false;
    } finally {
      if (requestVersion === vendorsRequestVersion.current) {
        setVendorsReady(true);
      }
    }
  }, []);

  const fetchHomeData = useCallback(
    async (requestLocation = true) => {
      const requestVersion = ++homeRequestVersion.current;
      const isCurrent = () => requestVersion === homeRequestVersion.current;

      loadingHomeData.current = true;
      loadingProductsPage.current = false;
      setLoadingMore(false);
      if (!hasLoaded.current) setLoading(true);

      try {
        const [categoryResult, marketResult, addressResult, productPage] =
          await Promise.all([
            supabase.from("categories").select("name, image_path").limit(50),
            supabase
              .from("markets")
              .select(
                "id, name, coordinates, image_path, vendors(id, vendor_status)",
              )
              .limit(30),
            auth.session?.user.id
              ? supabase
                  .from("addresses")
                  .select("province, city, coordinates")
                  .eq("owner_type", "user")
                  .eq("owner_id", auth.session.user.id)
                  .eq("is_default", true)
                  .limit(1)
                  .maybeSingle()
              : Promise.resolve({ data: null, error: null }),
            fetchProducts(),
          ]);

        if (!isCurrent()) return true;

        if (categoryResult.error) throw categoryResult.error;
        if (marketResult.error) throw marketResult.error;

        const savedAddress = addressResult.data;
        const coordinates = isCoordinates(savedAddress?.coordinates)
          ? savedAddress.coordinates
          : null;
        const locationLabel = formatLocationLabel(
          savedAddress?.province,
          savedAddress?.city,
        );
        const categoryOrder = [
          "Vegetables",
          "Fruits",
          "Meat",
          "Poultry",
          "Seafood",
          "Eggs",
          "Rice & Grains",
          "Spices",
          "Others",
        ];

        setCategories(
          (categoryResult.data ?? [])
            .map((category) => ({
              label: category.name,
              image: category.image_path
                ? {
                    uri: supabase.storage
                      .from("categories")
                      .getPublicUrl(category.image_path).data.publicUrl,
                  }
                : null,
            }))
            .sort((firstCategory, secondCategory) => {
              const firstIndex = categoryOrder.indexOf(firstCategory.label);
              const secondIndex = categoryOrder.indexOf(secondCategory.label);

              return (
                (firstIndex < 0 ? 99 : firstIndex) -
                (secondIndex < 0 ? 99 : secondIndex)
              );
            }),
        );
        const applyMarketDistances = (
          locationCoordinates: Coordinates | null,
        ) =>
          setNearbyMarkets(
            (marketResult.data ?? [])
              .map((market: any) => {
                const distance =
                  locationCoordinates && isCoordinates(market.coordinates)
                    ? calculateDistanceInKm(
                        locationCoordinates,
                        market.coordinates,
                      )
                    : null;

                return {
                  id: String(market.id),
                  name: /public market/i.test(market.name)
                    ? market.name
                    : `${market.name} Public Market`,
                  address:
                    distance === null
                      ? "Distance unavailable"
                      : formatDistance(distance),
                  vendorCount: (market.vendors ?? []).filter(
                    (vendor: any) => vendor.vendor_status === "approved",
                  ).length,
                  distanceInKm: distance,
                  image: market.image_path
                    ? {
                        uri: supabase.storage
                          .from("markets")
                          .getPublicUrl(market.image_path).data.publicUrl,
                      }
                    : null,
                };
              })
              .sort(
                (firstMarket, secondMarket) =>
                  (firstMarket.distanceInKm ?? Infinity) -
                  (secondMarket.distanceInKm ?? Infinity),
              )
              .slice(0, 10),
          );
        const deviceLocationRequest =
          locationRequest.current ??
          (requestLocation ? getDeviceLocation() : null);
        const locationVersion = ++locationBindingVersion.current;
        const applyDeviceLocation = (deviceLocation: DeviceLocation) => {
          setDeliveryLocation(
            deviceLocation.label || locationLabel || "Location unavailable",
          );
          applyMarketDistances(deviceLocation.coordinates ?? coordinates);
        };

        setPopularItems(productPage.products);
        setHasMoreProducts(productPage.hasMore);
        setMoreProductsError(false);
        setHasError(false);
        hasHomeData.current = true;

        if (resolvedDeviceLocation.current) {
          applyDeviceLocation(resolvedDeviceLocation.current);
        } else {
          setDeliveryLocation(
            locationLabel ||
              (deviceLocationRequest
                ? "Finding your location…"
                : "Location unavailable"),
          );
          applyMarketDistances(coordinates);

          void deviceLocationRequest?.then((deviceLocation) => {
            if (
              locationVersion !== locationBindingVersion.current ||
              deviceLocationRequest !== locationRequest.current
            ) {
              return;
            }

            resolvedDeviceLocation.current = deviceLocation;
            applyDeviceLocation(deviceLocation);
          });
        }
        return true;
      } catch (error) {
        if (!isCurrent()) return true;

        console.error("Home data could not be loaded", error);
        if (!hasHomeData.current) {
          setHasError(true);
          setDeliveryLocation("Location unavailable");
        }
        return false;
      } finally {
        if (isCurrent()) {
          loadingHomeData.current = false;
          hasLoaded.current = true;
          setLoading(false);
        }
      }
    },
    [auth.session?.user.id, fetchProducts, getDeviceLocation],
  );

  const handleLoadMore = useCallback(async () => {
    if (loadingProductsPage.current || loadingHomeData.current) return;

    const requestVersion = homeRequestVersion.current;
    const isCurrent = () => requestVersion === homeRequestVersion.current;

    loadingProductsPage.current = true;
    setLoadingMore(true);
    setMoreProductsError(false);

    try {
      const page = await fetchProducts(popularItems.length);

      if (!isCurrent()) return;

      setPopularItems((current) => [...current, ...page.products]);
      setHasMoreProducts(page.hasMore);
    } catch {
      if (isCurrent()) setMoreProductsError(true);
    } finally {
      if (isCurrent()) {
        loadingProductsPage.current = false;
        setLoadingMore(false);
      }
    }
  }, [fetchProducts, popularItems.length]);

  const refresh = usePullToRefresh(async () => {
    const [homeLoaded, vendorsLoaded] = await Promise.all([
      fetchHomeData(false),
      fetchPopularVendors(),
      cart.fetchCartCount(),
    ]);

    if (!homeLoaded || !vendorsLoaded) {
      snackbar.showSnackbar("Couldn’t refresh the market. Try again.");
    }
  }, !loading && !auth.isLoading);

  useEffect(() => {
    if (!auth.isLoading) {
      void fetchHomeData();
      void fetchPopularVendors();
    }

    return () => {
      homeRequestVersion.current += 1;
      locationBindingVersion.current += 1;
      vendorsRequestVersion.current += 1;
    };
  }, [auth.isLoading, fetchHomeData, fetchPopularVendors]);

  return {
    categories,
    popularItems,
    nearbyMarkets,
    popularVendors,
    deliveryLocation,
    loading,
    hasError,
    vendorsError,
    vendorsReady,
    loadingMore,
    hasMoreProducts,
    moreProductsError,
    isLoggedIn: !!auth.session,
    authLoading: auth.isLoading,
    cartCount: cart.cartCount,
    fetchHomeData,
    fetchPopularVendors,
    handleLoadMore,
    refreshing: refresh.refreshing,
    handleRefresh: refresh.handleRefresh,
    handleRefreshLocation: () => {
      locationRequest.current = null;
      resolvedDeviceLocation.current = null;
      void fetchHomeData();
    },
    handleOpenSearch: () => router.push("/(app)/search"),
    handleOpenCart: () => router.push("/(app)/cart"),
    handleOpenCategory: (categoryName: string) =>
      router.push({
        pathname: "/(app)/categories/[categoryName]",
        params: { categoryName },
      }),
    handleOpenMarket: (marketId: string) =>
      router.push({
        pathname: "/(app)/public-markets/[marketId]",
        params: { marketId },
      }),
    handleOpenProduct: (productId: string) =>
      router.push(`/(app)/products/${productId}`),
    handleOpenVendor: (vendorId: string) =>
      router.push(`/(app)/vendors/${vendorId}` as Href),
    handleLogin: () => router.push("/(auth)/login"),
    handleRegister: () => router.push("/(auth)/register"),
  };
};
