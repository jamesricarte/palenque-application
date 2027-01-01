import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useQuery } from "@tanstack/react-query";

import {
  getRiderOfferKey,
  type NotificationRecord,
} from "@palenque/native-notifications";
import { fetchDeliveryDetail } from "@/src/features/deliveries/deliveryDetailQuery";
import { deliveryListKey } from "@/src/features/deliveries/deliveryListQuery";
import { useDeliveryStateContext } from "@/src/providers/DeliveryProvider";

type OfferState = { accountId: string; key: string };
type OfferOptions = {
  ready: boolean;
  notification: NotificationRecord | null | undefined;
  markOfferSeen: (
    offer: Pick<NotificationRecord, "id" | "created_at">,
  ) => Promise<void>;
  open: (id: number) => Promise<boolean>;
};

export function useDeliveryOffer({
  ready,
  notification,
  markOfferSeen,
  open,
}: OfferOptions) {
  const state = useDeliveryStateContext();
  const accountId = state.accountId;
  const offerKey =
    ready && accountId && notification
      ? `${accountId}:${getRiderOfferKey(notification)}`
      : undefined;
  const deliveryId = notification?.entity_id;
  const currentOffer = useRef(offerKey);
  const dismissed = useRef<string | undefined>(undefined);
  const pendingOpen = useRef<OfferState | null>(null);

  const [foregroundSince, setForegroundSince] = useState(
    AppState.currentState === "active" ? Date.now() : null,
  );
  const [dismissedOffer, setDismissedOffer] = useState<string>();
  const [opening, setOpening] = useState<OfferState | null>(null);
  const [failure, setFailure] = useState<(OfferState & { message: string }) | null>(
    null,
  );

  currentOffer.current = offerKey;

  const matches = (entry: OfferState | null) =>
    entry !== null && entry.key === offerKey;
  const active = Boolean(offerKey) && dismissedOffer !== offerKey;
  const processing = Boolean(state.processingId) || matches(opening);

  useEffect(() => {
    const onAppState = (status: typeof AppState.currentState) => {
      setForegroundSince((previous) =>
        status === "active" ? previous ?? Date.now() : null,
      );
    };
    const subscription = AppState.addEventListener("change", onAppState);

    onAppState(AppState.currentState);
    return () => subscription.remove();
  }, []);

  const detail = useQuery({
    queryKey: [...deliveryListKey(accountId), "offer", deliveryId, offerKey],
    enabled: active && foregroundSince !== null,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const delivery = await fetchDeliveryDetail(
        accountId,
        String(deliveryId),
        signal,
      );

      return delivery?.status === "offered" ? delivery : null;
    },
  });

  const minimize = useCallback(() => {
    if (
      !notification ||
      !offerKey ||
      currentOffer.current !== offerKey ||
      dismissed.current === offerKey
    ) {
      return;
    }

    dismissed.current = offerKey;
    setDismissedOffer(offerKey);
    void markOfferSeen(notification).catch(() => {});
  }, [markOfferSeen, notification, offerKey]);

  useEffect(() => {
    if (active && detail.data === null) minimize();
  }, [active, detail.data, minimize]);

  if (!active || !accountId || !notification || !offerKey || !detail.data) {
    return null;
  }

  const delivery = detail.data;
  const entry = { accountId, key: offerKey };

  const openDetails = async () => {
    if (processing || pendingOpen.current?.accountId === accountId) return;

    pendingOpen.current = entry;
    setOpening(entry);
    setFailure(null);

    try {
      if (await open(notification.id)) minimize();
      else if (currentOffer.current === offerKey) {
        setFailure({ ...entry, message: "Couldn’t open the request. Try again." });
      }
    } finally {
      if (pendingOpen.current === entry) {
        pendingOpen.current = null;
        setOpening(null);
      }
    }
  };

  const respond = async (action: "accept" | "decline") => {
    if (processing || pendingOpen.current?.accountId === accountId) return;

    setFailure(null);

    if (
      await state.action(delivery.id, action, (error) => {
        if (currentOffer.current !== offerKey) return;

        setFailure({
          ...entry,
          message: error instanceof Error ? error.message : "Please try again.",
        });
      })
    ) {
      minimize();
    }
  };

  return {
    key: offerKey,
    delivery,
    visible: foregroundSince !== null && detail.dataUpdatedAt >= foregroundSince,
    processing,
    error: matches(failure) ? failure?.message : undefined,
    minimize,
    openDetails,
    respond,
  };
}
