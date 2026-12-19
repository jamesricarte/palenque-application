import type { QuickAddProduct } from "@/src/features/app/consumer-tabs/home/quickAddHomeProduct";
import { useCallback, useEffect, useRef, useState } from "react";
import { router, useFocusEffect, type Href } from "expo-router";
import * as Location from "expo-location";

import { supabase } from "@/src/config/supabaseClient";
import { supabaseFunctions } from "@/src/config/supabaseFunctions";
import { useAuth } from "@/src/hooks/useAuth";
import { useBasketCount } from "@/src/hooks/useBasketCount";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";
import { useSnackbar } from "@/src/hooks/useSnackbar";
import { useSelectedDeliveryAddress } from "@/src/hooks/useSelectedDeliveryAddress";
import { getInitials } from "@palenque/shared-utils";
import { fetchHomeProducts } from "@/src/features/app/consumer-tabs/home/homeProductsApi";
import {
  checkoutAddressColumns,
  type CheckoutAddress,
} from "@/src/features/app/checkout/address";
import { formatDeliveryAddressLabel } from "@/src/features/app/consumer-tabs/home/deliveryAddressLabel";
import {
  calculateDistanceInKm,
  formatLocationLabel,
  formatMarketName,
  isCoordinates,
} from "@/src/features/app/consumer-tabs/home/locationUtils";
import type {
  Coordinates,
  HomeCategory,
  HomeMarket,
  HomeProduct,
  HomeVendor,
} from "@/src/features/app/consumer-tabs/home/homeTypes";

type DeviceLocation = {
  coordinates: Coordinates | null;
  label: string;
};

type ProductPagination = {
  coordinates: Coordinates | null;
  nextCursor: string | undefined;
  failed: boolean;
};

export const useHome = () => {
  const auth = useAuth();
  const basket = useBasketCount();
  const snackbar = useSnackbar();
  const selectedDeliveryAddress = useSelectedDeliveryAddress();
  const hasLoaded = useRef(false);
  const hasHomeData = useRef(false);
  const hasVendorData = useRef(false);
  const homeRequestVersion = useRef(0);
  const vendorsRequestVersion = useRef(0);
  const loadingHomeData = useRef(false);
  const loadingProductsPage = useRef(false);
  const locationRequest = useRef<Promise<DeviceLocation> | null>(null);
  const resolvedDeviceLocation = useRef<DeviceLocation | null>(null);
  const productPagination = useRef<ProductPagination | null>(null);
  const addressRequestVersion = useRef(0);
  const addressPageOffset = useRef(0);
  const loadingAddressPage = useRef(false);
  const addressOwnerId = useRef(auth.session?.user.id ?? null);
  const marketCoordinates = useRef<Coordinates | null>(null);
  const addingProduct = useRef(false);

  const [portionProduct, setPortionProduct] = useState<QuickAddProduct | null>(
    null,
  );
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [categories, setCategories] = useState<HomeCategory[]>([]);
  const [popularItems, setPopularItems] = useState<HomeProduct[]>([]);
  const [nearbyMarkets, setNearbyMarkets] = useState<HomeMarket[]>([]);
  const [popularVendors, setPopularVendors] = useState<HomeVendor[]>([]);
  const [deviceLocationLabel, setDeviceLocationLabel] = useState(
    "Finding your location…",
  );
  const [addressSheetVisible, setAddressSheetVisible] = useState(false);
  const [deliveryAddresses, setDeliveryAddresses] = useState<CheckoutAddress[]>(
    [],
  );
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [addressesLoadingMore, setAddressesLoadingMore] = useState(false);
  const [addressesHasMore, setAddressesHasMore] = useState(false);
  const [addressesError, setAddressesError] = useState("");
  const [addressesMoreError, setAddressesMoreError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [vendorsError, setVendorsError] = useState(false);
  const [vendorsReady, setVendorsReady] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreProductsError, setMoreProductsError] = useState(false);
  const [hasMoreProducts, setHasMoreProducts] = useState(false);

  const getDeviceLocation = useCallback(() => {
    if (!locationRequest.current) {
      const request = (async () => {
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

          if (!isCoordinates(coordinates))
            return { coordinates: null, label: "" };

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
      locationRequest.current = request;

      void request.then((deviceLocation) => {
        if (locationRequest.current === request) {
          resolvedDeviceLocation.current = deviceLocation;
        }
      });
    }

    return locationRequest.current;
  }, []);

  const replaceProducts = useCallback(
    (
      coordinates: Coordinates | null,
      page: Awaited<ReturnType<typeof fetchHomeProducts>>,
    ) => {
      productPagination.current = {
        coordinates,
        nextCursor: page.nextCursor,
        failed: false,
      };
      loadingProductsPage.current = false;
      setPopularItems(page.products);
      setHasMoreProducts(Boolean(page.nextCursor));
      setLoadingMore(false);
      setMoreProductsError(false);
    },
    [],
  );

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
          marketName: vendor.marketName?.trim()
            ? formatMarketName(vendor.marketName.trim())
            : null,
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
        const [categoryResult, marketResult, addressResult] = await Promise.all(
          [
            supabase.from("categories").select("name, image_path").limit(50),
            supabase
              .from("markets")
              .select(
                "id, name, location_name, coordinates, image_path, vendors(id, vendor_status)",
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
          ],
        );

        if (!isCurrent()) return true;

        if (categoryResult.error) throw categoryResult.error;
        if (marketResult.error) throw marketResult.error;

        const savedAddress = addressResult.data;
        const coordinates = isCoordinates(savedAddress?.coordinates)
          ? savedAddress.coordinates
          : null;
        const rankingCoordinates =
          resolvedDeviceLocation.current?.coordinates ?? coordinates;
        const productPage = await fetchHomeProducts(rankingCoordinates);

        if (!isCurrent()) return true;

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
        ) => {
          marketCoordinates.current = locationCoordinates;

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
                  name: formatMarketName(market.name),
                  address:
                    market.location_name?.trim() || "Location unavailable",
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
        };
        const deviceLocationRequest =
          locationRequest.current ??
          (requestLocation ? getDeviceLocation() : null);
        const applyDeviceLocation = async (deviceLocation: DeviceLocation) => {
          if (
            !isCurrent() ||
            deviceLocationRequest !== locationRequest.current
          ) {
            return;
          }

          const currentCoordinates = deviceLocation.coordinates ?? coordinates;

          setDeviceLocationLabel(
            deviceLocation.label || locationLabel || "Location unavailable",
          );
          applyMarketDistances(currentCoordinates);

          if (
            currentCoordinates?.latitude === rankingCoordinates?.latitude &&
            currentCoordinates?.longitude === rankingCoordinates?.longitude
          ) {
            return;
          }

          try {
            const page = await fetchHomeProducts(currentCoordinates);

            if (isCurrent()) replaceProducts(currentCoordinates, page);
          } catch (error) {
            if (isCurrent())
              console.error("Product ranking could not be refreshed", error);
          }
        };

        replaceProducts(rankingCoordinates, productPage);
        setHasError(false);
        hasHomeData.current = true;

        if (resolvedDeviceLocation.current) {
          void applyDeviceLocation(resolvedDeviceLocation.current);
        } else {
          setDeviceLocationLabel(
            locationLabel ||
              (deviceLocationRequest
                ? "Finding your location…"
                : "Location unavailable"),
          );
          applyMarketDistances(coordinates);

          void deviceLocationRequest?.then(applyDeviceLocation);
        }
        return true;
      } catch (error) {
        if (!isCurrent()) return true;

        console.error("Home data could not be loaded", error);
        if (!hasHomeData.current) {
          setHasError(true);
          setDeviceLocationLabel("Location unavailable");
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
    [auth.session?.user.id, getDeviceLocation, replaceProducts],
  );

  const handleLoadMore = useCallback(async () => {
    const pagination = productPagination.current;

    if (
      !pagination?.nextCursor ||
      loadingProductsPage.current ||
      loadingHomeData.current
    ) {
      return;
    }

    const requestVersion = homeRequestVersion.current;
    const isCurrent = () =>
      requestVersion === homeRequestVersion.current &&
      pagination === productPagination.current;

    loadingProductsPage.current = true;
    setLoadingMore(true);
    setMoreProductsError(false);

    try {
      const page = await fetchHomeProducts(
        pagination.coordinates,
        pagination.nextCursor,
      );

      if (!isCurrent()) return;

      pagination.nextCursor = page.nextCursor;
      pagination.failed = false;
      setPopularItems((current) => {
        const listedIds = new Set(current.map((product) => product.id));

        return [
          ...current,
          ...page.products.filter((product) => !listedIds.has(product.id)),
        ];
      });
      setHasMoreProducts(Boolean(page.nextCursor));
    } catch {
      if (isCurrent()) {
        pagination.failed = true;
        setMoreProductsError(true);
      }
    } finally {
      if (isCurrent()) {
        loadingProductsPage.current = false;
        setLoadingMore(false);
      }
    }
  }, []);

  const handleEndReached = useCallback(() => {
    if (!productPagination.current?.failed) void handleLoadMore();
  }, [handleLoadMore]);

  const fetchDeliveryAddresses = useCallback(
    async (reset = false) => {
      if (!reset && (loadingAddressPage.current || !addressesHasMore)) return;

      const ownerId = auth.session?.user.id;
      const requestVersion = reset
        ? ++addressRequestVersion.current
        : addressRequestVersion.current;

      loadingAddressPage.current = true;

      if (reset) {
        addressPageOffset.current = 0;
        setDeliveryAddresses([]);
        setAddressesHasMore(false);
        setAddressesError("");
        setAddressesLoading(true);
      } else {
        setAddressesLoadingMore(true);
        setAddressesMoreError(false);
      }

      if (!ownerId) {
        setDeliveryAddresses([]);
        setAddressesHasMore(false);
        setAddressesLoading(false);
        setAddressesLoadingMore(false);
        loadingAddressPage.current = false;
        return;
      }

      try {
        const pageSize = 20;
        const offset = addressPageOffset.current;
        const result = await supabase
          .from("addresses")
          .select(checkoutAddressColumns)
          .eq("owner_type", "user")
          .eq("owner_id", ownerId)
          .order("id", { ascending: true })
          .range(offset, offset + pageSize - 1)
          .overrideTypes<CheckoutAddress[], { merge: false }>();

        if (result.error) throw result.error;
        if (requestVersion !== addressRequestVersion.current) return;

        const page = result.data ?? [];

        addressPageOffset.current = offset + page.length;
        setAddressesHasMore(page.length === pageSize);
        setDeliveryAddresses((current) =>
          reset
            ? page
            : [
                ...current,
                ...page.filter(
                  (address) => !current.some((item) => item.id === address.id),
                ),
              ],
        );
      } catch {
        if (requestVersion === addressRequestVersion.current) {
          if (reset) {
            setAddressesError("Your delivery addresses could not be loaded.");
          } else {
            setAddressesMoreError(true);
          }
        }
      } finally {
        if (requestVersion === addressRequestVersion.current) {
          setAddressesLoading(false);
          setAddressesLoadingMore(false);
          loadingAddressPage.current = false;
        }
      }
    },
    [auth.session?.user.id, addressesHasMore],
  );

  useEffect(() => {
    const ownerId = auth.session?.user.id ?? null;

    if (addressOwnerId.current === ownerId) return;

    addressOwnerId.current = ownerId;
    addressRequestVersion.current += 1;
    addressPageOffset.current = 0;
    loadingAddressPage.current = false;
    setAddressSheetVisible(false);
    setDeliveryAddresses([]);
    setAddressesLoading(false);
    setAddressesLoadingMore(false);
    setAddressesHasMore(false);
    setAddressesError("");
    setAddressesMoreError(false);
  }, [auth.session?.user.id]);

  useFocusEffect(
    useCallback(() => {
      if (!auth.isLoading && !selectedDeliveryAddress.isLoading) {
        void selectedDeliveryAddress.refreshAddress().catch(() => null);
      }
    }, [
      auth.isLoading,
      selectedDeliveryAddress.isLoading,
      selectedDeliveryAddress.refreshAddress,
    ]),
  );

  const refresh = usePullToRefresh(async () => {
    const [homeLoaded, vendorsLoaded] = await Promise.all([
      fetchHomeData(false),
      fetchPopularVendors(),
      basket.fetchBasketCount(),
      selectedDeliveryAddress.refreshAddress().catch(() => null),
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
      vendorsRequestVersion.current += 1;
    };
  }, [auth.isLoading, fetchHomeData, fetchPopularVendors]);

  const handleAddProduct = async (productId: string) => {
    if (addingProduct.current) return;
    if (!auth.session) {
      router.push("/(auth)/login");
      return;
    }

    addingProduct.current = true;
    setAddingProductId(productId);

    try {
      const { quickAddHomeProduct } =
        await import("@/src/features/app/consumer-tabs/home/quickAddHomeProduct");
      const portionSelection = await quickAddHomeProduct(productId);

      if (portionSelection) {
        setPortionProduct(portionSelection);
        return;
      }

      void basket.fetchBasketCount();
      snackbar.showSnackbar("Added to your basket");
    } catch (error) {
      snackbar.showSnackbar(
        error instanceof Error
          ? error.message
          : "Could not add this item. Try again.",
      );
    } finally {
      addingProduct.current = false;
      setAddingProductId(null);
    }
  };

  return {
    addingProductId,
    portionProduct,
    handleClosePortionSheet: () => setPortionProduct(null),
    handlePortionAdded: () => {
      setPortionProduct(null);
      void basket.fetchBasketCount();
      snackbar.showSnackbar("Added to your basket");
    },
    handleAddProduct,
    handleOpenMarkets: () =>
      router.push({
        pathname: "/(app)/public-markets",
        params: marketCoordinates.current
          ? {
              latitude: String(marketCoordinates.current.latitude),
              longitude: String(marketCoordinates.current.longitude),
            }
          : {},
      }),
    categories,
    popularItems,
    nearbyMarkets,
    popularVendors,
    deliveryLocation: selectedDeliveryAddress.isLoading
      ? "Loading address…"
      : formatDeliveryAddressLabel(selectedDeliveryAddress.selectedAddress),
    deviceLocationLabel,
    addressSheetVisible,
    deliveryAddresses: selectedDeliveryAddress.selectedAddress
      ? [
          selectedDeliveryAddress.selectedAddress,
          ...deliveryAddresses.filter(
            (address) =>
              address.id !== selectedDeliveryAddress.selectedAddressId,
          ),
        ]
      : deliveryAddresses,
    selectedDeliveryAddressId: selectedDeliveryAddress.selectedAddressId,
    addressesLoading,
    addressesLoadingMore,
    addressesHasMore,
    addressesError,
    addressesMoreError,
    loading,
    hasError,
    vendorsError,
    vendorsReady,
    loadingMore,
    hasMoreProducts,
    moreProductsError,
    isLoggedIn: !!auth.session,
    authLoading: auth.isLoading,
    basketCount: basket.basketCount,
    fetchHomeData,
    fetchPopularVendors,
    handleEndReached,
    handleLoadMore,
    refreshing: refresh.refreshing,
    handleRefresh: refresh.handleRefresh,
    handleOpenDeliveryAddressSheet: () => {
      setAddressSheetVisible(true);
      if (!selectedDeliveryAddress.isLoading) {
        void selectedDeliveryAddress.refreshAddress().catch(() => null);
      }
      void fetchDeliveryAddresses(true);
    },
    handleCloseDeliveryAddressSheet: () => setAddressSheetVisible(false),
    handleRetryDeliveryAddresses: () => void fetchDeliveryAddresses(true),
    handleLoadMoreDeliveryAddresses: () => void fetchDeliveryAddresses(),
    handleSelectDeliveryAddress: (addressId: number) => {
      const address = [
        selectedDeliveryAddress.selectedAddress,
        ...deliveryAddresses,
      ].find((item) => item?.id === addressId);

      if (!address) return;

      selectedDeliveryAddress.selectAddress(address);
      setAddressSheetVisible(false);
    },
    handleAddDeliveryAddress: () => {
      setAddressSheetVisible(false);
      router.push(auth.session ? "/(app)/addresses" : "/(auth)/login");
    },
    handleOpenSearch: () => router.push("/(app)/search"),
    handleOpenBasket: () => router.push("/(app)/basket"),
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
