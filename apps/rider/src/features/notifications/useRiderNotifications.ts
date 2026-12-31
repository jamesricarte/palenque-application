import { useRootNavigationState, useRouter, useSegments } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useNotificationFeed,
  useOpenNotification,
  usePushPreferences,
  usePushResponses,
  type NotificationDestination,
} from "@palenque/native-notifications";

import { riderApi } from "@/src/config/riderApi";
import { supabase } from "@/src/config/supabaseClient";
import { deliveryListKey } from "@/src/features/deliveries/deliveryListQuery";
import useAuth from "@/src/hooks/useAuth";

export function useRiderNotifications() {
  const auth = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const navigation = useRootNavigationState();
  const segments: readonly string[] = useSegments();
  const userId =
    !auth.loading && auth.enrolled && auth.hasRiderRole && !auth.isAdmin
      ? auth.session?.user.id
      : undefined;
  const ready =
    Boolean(navigation?.key) &&
    (segments[0] === "(tabs)" || segments[0] === "deliveries");

  const [dismissedId, setDismissedId] = useState<number>();
  const [offerError, setOfferError] = useState<string>();
  const lastOffer = useRef<number | undefined>(undefined);

  const feed = useNotificationFeed(supabase, userId, true);
  const push = usePushPreferences(supabase, "rider", userId);
  const offerId = feed.offer?.id;

  useEffect(() => {
    if (!userId || !offerId || lastOffer.current === offerId) return;
    lastOffer.current = offerId;
    void queryClient.invalidateQueries({ queryKey: deliveryListKey(userId) });
  }, [offerId, queryClient, userId]);

  const resolve = useCallback(
    async (notification: NotificationDestination) => {
      const { audience, entity_id: id, type } = notification;

      if (
        !userId ||
        audience !== "rider" ||
        type !== "rider_delivery_offer" ||
        !id ||
        !Number.isSafeInteger(id) ||
        id < 1
      )
        return;

      try {
        const result = await riderApi(
          "detail",
          { deliveryId: id },
          { accountId: userId },
        );
        if (
          result.deliveries?.some(
            (delivery: { id: number }) => delivery.id === id,
          )
        ) {
          return () =>
            router.push({
              pathname: "/deliveries/[id]",
              params: { id: String(id) },
            });
        }
      } catch (failure) {
        const status = (failure as { status?: number }).status;
        if (status !== 403 && status !== 404 && status !== 409) throw failure;
      }
    },
    [router, userId],
  );

  const onUnavailable = useCallback(
    () => router.navigate("/(tabs)/deliveries"),
    [router],
  );
  const onError = useCallback(
    () => setOfferError("Couldn’t open the request. Try again."),
    [],
  );
  const open = useOpenNotification(
    supabase,
    userId,
    resolve,
    onUnavailable,
    onError,
    feed.refresh,
  );

  usePushResponses(userId, ready, open, feed.refresh);

  const offer = ready && offerId !== dismissedId ? feed.offer : null;

  return {
    push,
    offer: offer && offerError ? { ...offer, body: offerError } : offer,
    openOffer: async () => {
      if (!offer) return;

      setOfferError(undefined);
      if (await open(offer.id)) {
        setDismissedId(offer.id);
        void feed.markSeen("rider", offer.id).catch(() => {});
      }
    },
    dismissOffer: () => {
      setOfferError(undefined);
      setDismissedId(offerId);
      if (offerId) void feed.markSeen("rider", offerId).catch(() => {});
    },
  };
}
