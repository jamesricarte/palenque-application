import { useRootNavigationState, useRouter, useSegments } from "expo-router";
import { useCallback } from "react";
import {
  useNotificationFeed,
  useOpenNotification,
  usePushPreferences,
  usePushResponses,
  type NotificationDestination,
} from "@palenque/native-notifications";

import { supabase } from "@/src/config/supabaseClient";
import { fetchDeliveryDetail } from "@/src/features/deliveries/deliveryDetailQuery";
import { useDeliveryOffer } from "@/src/features/notifications/useDeliveryOffer";
import { useDeliveryStateContext } from "@/src/providers/DeliveryProvider";

export function useRiderNotifications() {
  const deliveries = useDeliveryStateContext();
  const router = useRouter();
  const navigation = useRootNavigationState();
  const segments: readonly string[] = useSegments();
  const userId = deliveries.accountId;
  const ready =
    Boolean(navigation?.key) &&
    (segments[0] === "(tabs)" || segments[0] === "deliveries");

  const feed = useNotificationFeed(supabase, userId, true);
  const push = usePushPreferences(supabase, "rider", userId);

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

      const delivery = await fetchDeliveryDetail(userId, String(id));

      if (delivery) {
        return () =>
          router.push({
            pathname: "/deliveries/[id]",
            params: { id: delivery.id },
          });
      }
    },
    [router, userId],
  );

  const onUnavailable = useCallback(
    () => router.navigate("/(tabs)/deliveries"),
    [router],
  );
  const onError = useCallback(() => undefined, []);
  const open = useOpenNotification(
    supabase,
    userId,
    resolve,
    onUnavailable,
    onError,
    feed.refresh,
  );

  usePushResponses(userId, ready, open, feed.refresh);

  const offer = useDeliveryOffer({
    ready,
    notification: feed.offer,
    markOfferSeen: feed.markOfferSeen,
    open,
  });

  return { push, offer };
}
