import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { supabase } from "@/src/config/supabaseClient";
import type {
  Coordinates,
  HomeMarket,
} from "@/src/features/app/consumer-tabs/home/homeTypes";
import {
  calculateDistanceInKm,
  formatMarketName,
  isCoordinates,
} from "@/src/features/app/consumer-tabs/home/locationUtils";
import { useAuth } from "@/src/hooks/useAuth";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";
import { useSnackbar } from "@/src/hooks/useSnackbar";

const pageSize = 12;
const fetchSize = 100;

type MarketRow = {
  id: number;
  name: string;
  location_name: string | null;
  coordinates: unknown;
  image_path: string | null;
  vendors: { id: number; vendor_status: string }[];
};

export const usePublicMarkets = () => {
  const params = useLocalSearchParams<{
    latitude?: string;
    longitude?: string;
  }>();
  const auth = useAuth();
  const snackbar = useSnackbar();
  const requestVersion = useRef(0);
  const hasLoaded = useRef(false);
  const latitude = params.latitude;
  const longitude = params.longitude;

  const [markets, setMarkets] = useState<HomeMarket[]>([]);
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchMarkets = useCallback(async () => {
    const version = ++requestVersion.current;

    if (!hasLoaded.current) setLoading(true);

    try {
      let coordinates: Coordinates | null = null;
      const routeCoordinates = {
        latitude: Number(latitude),
        longitude: Number(longitude),
      };

      if (latitude && longitude && isCoordinates(routeCoordinates)) {
        coordinates = routeCoordinates;
      } else if (auth.session?.user.id) {
        const addressResult = await supabase
          .from("addresses")
          .select("coordinates")
          .eq("owner_type", "user")
          .eq("owner_id", auth.session.user.id)
          .eq("is_default", true)
          .limit(1)
          .maybeSingle();

        if (isCoordinates(addressResult.data?.coordinates))
          coordinates = addressResult.data.coordinates;
      }

      const rows: MarketRow[] = [];
      let offset = 0;
      let hasMore = true;

      while (hasMore) {
        const result = await supabase
          .from("markets")
          .select(
            "id, name, location_name, coordinates, image_path, vendors(id, vendor_status)",
          )
          .order("id", { ascending: true })
          .range(offset, offset + fetchSize - 1)
          .overrideTypes<MarketRow[], { merge: false }>();

        if (version !== requestVersion.current) return true;
        if (result.error) throw result.error;

        const page = result.data ?? [];

        rows.push(...page);
        offset += page.length;
        hasMore = page.length === fetchSize;
      }

      if (version !== requestVersion.current) return true;

      setMarkets(
        rows
          .map((market) => ({
            id: String(market.id),
            name: formatMarketName(market.name),
            address: market.location_name?.trim() || "Location unavailable",
            vendorCount: market.vendors.filter(
              (vendor) => vendor.vendor_status === "approved",
            ).length,
            image: market.image_path
              ? {
                  uri: supabase.storage
                    .from("markets")
                    .getPublicUrl(market.image_path).data.publicUrl,
                }
              : null,
            distanceInKm:
              coordinates && isCoordinates(market.coordinates)
                ? calculateDistanceInKm(coordinates, market.coordinates)
                : null,
          }))
          .sort(
            (firstMarket, secondMarket) =>
              (firstMarket.distanceInKm ?? Infinity) -
              (secondMarket.distanceInKm ?? Infinity),
          ),
      );
      setError(false);
      hasLoaded.current = true;
      return true;
    } catch {
      if (version === requestVersion.current && !hasLoaded.current)
        setError(true);
      return false;
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [auth.session?.user.id, latitude, longitude]);

  useEffect(() => {
    void fetchMarkets();

    return () => {
      requestVersion.current += 1;
    };
  }, [fetchMarkets]);

  const refresh = usePullToRefresh(async () => {
    const succeeded = await fetchMarkets();

    if (!succeeded)
      snackbar.showSnackbar("Couldn’t refresh public markets. Try again.");
  }, !loading);

  return {
    markets: markets.slice(0, visibleCount),
    hasMore: markets.length > visibleCount,
    loading,
    error,
    refreshing: refresh.refreshing,
    handleRefresh: refresh.handleRefresh,
    handleRetry: fetchMarkets,
    handleLoadMore: () => setVisibleCount((current) => current + pageSize),
    handleBack: () =>
      router.canGoBack()
        ? router.back()
        : router.replace("/(app)/(consumer-tabs)/home"),
    handleOpenMarket: (marketId: string) =>
      router.push({
        pathname: "/(app)/public-markets/[marketId]",
        params: { marketId },
      }),
  };
};
