import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";

import { groupCartItems } from "@/src/features/app/cart/groupCartItems";
import { readCart } from "@/src/features/app/cart/readCart";
import type { CartItem, CartItemRow } from "@/src/features/app/cart/types";
import { updateCartItem } from "@/src/features/app/ordering/api";
import {
  getDeliveryFee,
  roundMoney,
  type Fulfillment,
} from "@/src/features/app/ordering/pricing";
import { useAuth } from "@/src/hooks/useAuth";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";

type CartSnapshot = {
  userId: string | null;
  rows: CartItemRow[];
};

export const useCart = (scopedVendorId?: number) => {
  const auth = useAuth();
  const userId = auth.session?.user.id ?? null;
  const requestVersion = useRef(0);
  const currentUserId = useRef(userId);
  const mutationLock = useRef(false);
  const navigationLock = useRef(false);

  currentUserId.current = userId;

  const [snapshot, setSnapshot] = useState<CartSnapshot | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [selectedVendorId, setSelectedVendorId] = useState<number | null>(null);
  const [fulfillment, setFulfillment] = useState<Fulfillment>("pickup");
  const [pendingItemId, setPendingItemId] = useState<number | null>(null);
  const [removalTarget, setRemovalTarget] = useState<CartItem | null>(null);
  const [mutationError, setMutationError] = useState("");

  const fetchCart = useCallback(async () => {
    const requestId = ++requestVersion.current;
    const isCurrent = () =>
      requestId === requestVersion.current && currentUserId.current === userId;

    setLoadError(false);

    try {
      const rows = userId ? await readCart(userId, isCurrent) : [];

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
  const canRefresh =
    scopedVendorId === undefined && !loading && pendingItemId === null;
  const refresh = usePullToRefresh(async () => {
    if (!mutationLock.current) await fetchCart();
  }, canRefresh);

  useFocusEffect(
    useCallback(() => {
      navigationLock.current = false;

      if (!auth.isLoading) void fetchCart();

      return () => {
        requestVersion.current += 1;
      };
    }, [auth.isLoading, fetchCart]),
  );

  const cartGroups = useMemo(
    () =>
      snapshot && snapshot.userId === userId
        ? groupCartItems(snapshot.rows)
        : [],
    [snapshot, userId],
  );
  const purchasableGroups = cartGroups.filter((group) => group.vendorAvailable);
  const selectedGroup =
    scopedVendorId !== undefined
      ? cartGroups.find((group) => group.vendorId === scopedVendorId)
      : (purchasableGroups.find(
          (group) => group.vendorId === selectedVendorId,
        ) ??
        (purchasableGroups.length === 1 ? purchasableGroups[0] : undefined));
  const subtotal = selectedGroup?.subtotal ?? 0;
  const deliveryFee = getDeliveryFee(fulfillment);
  const canCheckout = Boolean(
    selectedGroup?.vendorAvailable &&
    !selectedGroup.items.some((item) => item.unavailableReason) &&
    pendingItemId === null &&
    !loadError,
  );

  const updateQuantity = async (item: CartItem, quantity: number) => {
    if (mutationLock.current || !userId) return;

    mutationLock.current = true;
    setPendingItemId(item.id);
    setMutationError("");

    try {
      await updateCartItem(item.id, quantity);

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
            : "Couldn’t update your cart. Try again.",
        );
      }
    } finally {
      if (currentUserId.current === userId) await fetchCart();

      mutationLock.current = false;
      setPendingItemId(null);
    }
  };

  const handleOpenVendorCart = (vendorId: number) => {
    if (navigationLock.current || pendingItemId !== null) return;
    if (
      !cartGroups.some(
        (group) => group.vendorId === vendorId && group.vendorAvailable,
      )
    )
      return;

    setSelectedVendorId(vendorId);
    navigationLock.current = true;
    router.push({
      pathname: "/(app)/cart/[vendorId]",
      params: { vendorId: String(vendorId) },
    });
  };

  const handleCheckout = () => {
    if (!canCheckout || !selectedGroup?.vendorId || navigationLock.current)
      return;

    navigationLock.current = true;
    router.push({
      pathname: "/(app)/checkout",
      params: { vendorId: String(selectedGroup.vendorId), fulfillment },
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
    fetchCart,
    cartGroups,
    cartCount: cartGroups.reduce(
      (count, group) => count + group.items.length,
      0,
    ),
    numSelectableVendors: purchasableGroups.length,
    selectedGroup,
    selectVendor: setSelectedVendorId,
    fulfillment,
    setFulfillment,
    subtotal,
    deliveryFee,
    total: roundMoney(subtotal + deliveryFee),
    canCheckout,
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
    handleOpenVendorCart,
    changeQuantity: (item: CartItem, change: number) => {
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
