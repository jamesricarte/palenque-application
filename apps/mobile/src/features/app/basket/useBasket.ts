import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";

import { groupBasketItems } from "@/src/features/app/basket/groupBasketItems";
import { readBasket } from "@/src/features/app/basket/readBasket";
import type {
  BasketItem,
  BasketItemRow,
} from "@/src/features/app/basket/types";
import { updateBasketItem } from "@/src/features/app/ordering/api";
import { useAuth } from "@/src/hooks/useAuth";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";

type BasketSnapshot = {
  userId: string | null;
  rows: BasketItemRow[];
};

export const useBasket = () => {
  const auth = useAuth();
  const userId = auth.session?.user.id ?? null;
  const requestVersion = useRef(0);
  const currentUserId = useRef(userId);
  const mutationLock = useRef(false);
  const navigationLock = useRef(false);

  currentUserId.current = userId;

  const [snapshot, setSnapshot] = useState<BasketSnapshot | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [pendingItemId, setPendingItemId] = useState<number | null>(null);
  const [removalTarget, setRemovalTarget] = useState<BasketItem | null>(null);
  const [mutationError, setMutationError] = useState("");

  const fetchBasket = useCallback(async () => {
    const requestId = ++requestVersion.current;
    const isCurrent = () =>
      requestId === requestVersion.current && currentUserId.current === userId;

    setLoadError(false);

    try {
      const rows = userId ? await readBasket(userId, isCurrent) : [];

      if (isCurrent()) setSnapshot({ userId, rows });
    } catch {
      if (!isCurrent()) return;

      setLoadError(true);
      setSnapshot((current) =>
        current?.userId === userId ? current : { userId, rows: [] },
      );
    }
  }, [userId]);

  const loading = auth.isLoading || !snapshot || snapshot.userId !== userId;
  const canRefresh = !loading && pendingItemId === null;
  const refresh = usePullToRefresh(async () => {
    if (!mutationLock.current) await fetchBasket();
  }, canRefresh);

  useFocusEffect(
    useCallback(() => {
      navigationLock.current = false;

      if (!auth.isLoading) void fetchBasket();

      return () => {
        requestVersion.current += 1;
      };
    }, [auth.isLoading, fetchBasket]),
  );

  const basketGroups = useMemo(
    () =>
      snapshot && snapshot.userId === userId
        ? groupBasketItems(snapshot.rows)
        : [],
    [snapshot, userId],
  );
  const updateQuantity = async (item: BasketItem, quantity: number) => {
    if (mutationLock.current || !userId) return;

    mutationLock.current = true;
    setPendingItemId(item.id);
    setMutationError("");

    try {
      await updateBasketItem(item.id, quantity);

      setSnapshot((current) => {
        if (current?.userId !== userId) return current;

        const rows =
          quantity === 0
            ? current.rows.filter((row) => row.id !== item.id)
            : current.rows.map((row) =>
                row.id === item.id ? { ...row, quantity } : row,
              );

        return { userId, rows };
      });
    } catch (error) {
      if (currentUserId.current === userId) {
        setMutationError(
          error instanceof Error
            ? error.message
            : "Couldn’t update your basket. Try again.",
        );
      }
    } finally {
      if (currentUserId.current === userId) await fetchBasket();

      mutationLock.current = false;
      setPendingItemId(null);
    }
  };

  const handleCheckout = (vendorId: number) => {
    const group = basketGroups.find((entry) => entry.vendorId === vendorId);

    if (
      navigationLock.current ||
      pendingItemId !== null ||
      loadError ||
      !group?.vendorAvailable ||
      group.items.some((item) => Boolean(item.unavailableReason))
    )
      return;

    navigationLock.current = true;
    router.push({
      pathname: "/(app)/checkout",
      params: { vendorId: String(vendorId), fulfillment: "pickup" },
    });
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(app)/(consumer-tabs)/home");
  };

  return {
    isLoggedIn: Boolean(userId),
    loading,
    canRefresh,
    refreshing: refresh.refreshing,
    handleRefresh: refresh.handleRefresh,
    loadError,
    mutationError,
    fetchBasket,
    basketGroups,
    basketCount: basketGroups.reduce(
      (count, group) => count + group.items.length,
      0,
    ),
    canCheckout: pendingItemId === null && !loadError,
    pendingItemId,
    removalTarget,
    handleBack,
    handleBrowseProducts: () => {
      if (userId) router.navigate("/(app)/(consumer-tabs)/home");
      else router.push("/(auth)/login");
    },
    handleViewVendor: (vendorId: number) =>
      router.push(`/(app)/vendors/${vendorId}`),
    handleViewItem: (productId: number) =>
      router.push(`/(app)/products/${productId}`),
    handleCheckout,
    changeQuantity: (item: BasketItem, change: number) => {
      const quantity = item.quantity + change;

      if (quantity >= 1 && (change < 0 || item.canIncrease)) {
        void updateQuantity(item, quantity);
      }
    },
    requestRemoval: setRemovalTarget,
    cancelRemoval: () => setRemovalTarget(null),
    confirmRemoval: () => {
      if (!removalTarget) return;

      void updateQuantity(removalTarget, 0);
      setRemovalTarget(null);
    },
  };
};
