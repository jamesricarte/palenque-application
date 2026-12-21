import { useCallback, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";

import { riderApi } from "@/src/config/riderApi";
import {
  deliveryFilters,
  type Delivery,
  type DeliveryStatus,
} from "@/src/features/deliveries/deliveryData";
import type { RiderAction } from "@/src/features/deliveries/deliveryActionCopy";
import { useDeliveryActionConfirmation } from "@/src/features/deliveries/hooks/modals/useDeliveryActionConfirmation";
import { useDeliveryStateContext } from "@/src/providers/DeliveryProvider";
import { mapDelivery } from "@/src/features/deliveries/mapDelivery";
import useAuth from "@/src/hooks/useAuth";

type DeliveryFilter = (typeof deliveryFilters)[number];
type DeliveryPage = { rows: Delivery[]; hasMore: boolean; offset: number };
type DeliveryLoadError = { pageKey: string; message: string };

const filterStatuses: Partial<Record<DeliveryFilter, DeliveryStatus>> = {
  New: "offered",
  "To pick up": "assigned",
  "In transit": "picked_up",
  Delivered: "delivered",
};

const useDeliveries = () => {
  const router = useRouter();
  const auth = useAuth();
  const deliveryState = useDeliveryStateContext();
  const actions = useDeliveryActionConfirmation();
  const accountId = auth.session?.user.id;
  const requestVersion = useRef(0);
  const pages = useRef(new Map<string, DeliveryPage>());
  const currentPageKey = useRef("");
  const [selectedFilter, setSelectedFilter] = useState<DeliveryFilter>("All");
  const [, setRevision] = useState(0);
  const [fetching, setFetching] = useState(false);
  const [loadError, setLoadError] = useState<DeliveryLoadError | null>(null);
  const pageKey = `${accountId ?? ""}:${selectedFilter}`;
  const page = pages.current.get(pageKey);
  const error = loadError?.pageKey === pageKey ? loadError.message : "";

  currentPageKey.current = pageKey;

  const refresh = useCallback(
    async (append = false) => {
      if (!accountId || currentPageKey.current !== pageKey) return;

      const requestId = ++requestVersion.current;
      const previous = pages.current.get(pageKey);
      const isCurrent = () =>
        requestId === requestVersion.current && currentPageKey.current === pageKey;

      setFetching(true);
      setLoadError(null);

      try {
        const result = await riderApi("list", {
          status: filterStatuses[selectedFilter],
          offset: append ? (previous?.offset ?? 0) : 0,
          limit: 20,
        });

        if (!isCurrent()) return;

        const rows: Delivery[] = (result.deliveries ?? []).map(mapDelivery);
        const existing = append ? (previous?.rows ?? []) : [];

        pages.current.set(pageKey, {
          rows: [
            ...existing.filter(
              (item) => !rows.some((entry) => entry.id === item.id),
            ),
            ...rows,
          ],
          offset: (append ? (previous?.offset ?? 0) : 0) + rows.length,
          hasMore: rows.length === 20,
        });
        setRevision((current) => current + 1);
      } catch (failure) {
        if (!isCurrent()) return;

        setLoadError({
          pageKey,
          message: failure instanceof Error
            ? failure.message
            : "Unable to load deliveries.",
        });
      } finally {
        if (isCurrent()) {
          setFetching(false);
        }
      }
    },
    [accountId, pageKey, selectedFilter],
  );

  useFocusEffect(
    useCallback(() => {
      void refresh();

      return () => {
        requestVersion.current += 1;
      };
    }, [refresh]),
  );

  const handleOpenDelivery = (id: string) => {
    router.push({ pathname: "/deliveries/[id]", params: { id } });
  };

  const handleAction = (delivery: Delivery, action: RiderAction) => {
    actions.request(delivery, action, () => {
      void deliveryState.action(delivery.id, action).then(() => refresh());
    });
  };

  return {
    actions,
    processingId: deliveryState.processingId,
    handleAction,
    loading: !page && !error,
    updating: fetching,
    error,
    refresh: () => refresh(),
    hasMore: page?.hasMore ?? false,
    loadMore: () => {
      if (!fetching) void refresh(true);
    },
    deliveryFilters,
    selectedFilter,
    setSelectedFilter,
    visibleDeliveries: page?.rows ?? [],
    handleOpenDelivery,
  };
};

export default useDeliveries;
