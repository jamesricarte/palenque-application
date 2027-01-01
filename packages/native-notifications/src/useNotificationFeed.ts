import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  findUnseenRiderOffer,
  getRiderOfferKey,
  readSeenRiderOffers,
  riderOfferCutoff,
  saveSeenRiderOffers,
} from "./riderOffers";
import { notificationStorage } from "./storage";
import type {
  NotificationAudience,
  NotificationClient,
  NotificationRecord,
} from "./types";

const audiences = ["consumer", "vendor"] as const;
const noUnseen = { consumer: 0, vendor: 0, rider: 0 };
const seenKey = (userId: string, audience: NotificationAudience) =>
  `notifications.seen.${userId}.${audience}`;
const countKey = (userId: string | undefined) =>
  ["notifications", userId, "counts"] as const;
const riderOfferKey = (userId: string | undefined) =>
  ["notifications", userId, "latest-offer"] as const;

export function useNotificationFeed(
  client: NotificationClient,
  userId: string | undefined,
  rider: boolean,
) {
  const queryClient = useQueryClient();
  const currentAccount = useRef(userId);
  const seenWrites = useRef(Promise.resolve());
  const localRiderOffers = useRef(new Map<string, Set<string>>());

  currentAccount.current = userId;

  const refresh = useCallback(() => {
    if (!userId) return;
    void queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
  }, [queryClient, userId]);

  const counts = useQuery({
    queryKey: countKey(userId),
    enabled: Boolean(userId) && !rider,
    queryFn: async () => {
      if (!userId) return noUnseen;

      const countsByAudience = await Promise.all(
        audiences.map(async (audience) => {
          const last = Number(
            await notificationStorage.get(seenKey(userId, audience)),
          );
          const { count, error } = await client
            .from("notifications")
            .select("id", { head: true, count: "exact" })
            .eq("user_id", userId)
            .eq("audience", audience)
            .gt("id", last);

          if (error) throw error;
          return [audience, count ?? 0] as const;
        }),
      );

      return { ...noUnseen, ...Object.fromEntries(countsByAudience) };
    },
  });

  const offer = useQuery({
    queryKey: riderOfferKey(userId),
    enabled: Boolean(userId) && rider,
    queryFn: async ({ signal }) => {
      if (!userId) return null;

      const cutoff = riderOfferCutoff();
      const localKeys = localRiderOffers.current.get(userId) ?? new Set<string>();
      const seen = await readSeenRiderOffers(userId, localKeys, cutoff);

      return findUnseenRiderOffer(client, userId, seen, cutoff, signal);
    },
  });

  const markSeen = useCallback(
    (audience: Exclude<NotificationAudience, "rider">, latestId: number) => {
      if (!userId) return Promise.resolve();

      const operation = seenWrites.current.then(async () => {
        const key = seenKey(userId, audience);
        const previous = Number(await notificationStorage.get(key));

        if (previous >= latestId) return;

        await notificationStorage.set(key, String(latestId));

        if (currentAccount.current === userId) {
          void queryClient.invalidateQueries({ queryKey: countKey(userId) });
        }
      });

      seenWrites.current = operation.catch(() => undefined);
      return operation;
    },
    [queryClient, userId],
  );

  const markOfferSeen = useCallback(
    (offer: Pick<NotificationRecord, "id" | "created_at">) => {
      if (!userId) return Promise.resolve();

      const localKeys = localRiderOffers.current.get(userId) ?? new Set<string>();

      localKeys.add(getRiderOfferKey(offer));
      localRiderOffers.current.set(userId, localKeys);

      const operation = seenWrites.current.then(() =>
        saveSeenRiderOffers(userId, localKeys),
      );

      seenWrites.current = operation.catch(() => undefined);

      if (currentAccount.current === userId) {
        void queryClient.invalidateQueries({ queryKey: riderOfferKey(userId) });
      }

      return operation;
    },
    [queryClient, userId],
  );

  useEffect(() => {
    if (!userId) return;

    const channel = client
      .channel(`notifications:${userId}`, { config: { private: true } })
      .on("broadcast", { event: "changed" }, refresh)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") refresh();
      });
    const appState = AppState.addEventListener("change", (next) => {
      if (next === "active") refresh();
    });

    return () => {
      void client.removeChannel(channel);
      appState.remove();
      queryClient.removeQueries({ queryKey: ["notifications", userId] });
    };
  }, [client, queryClient, refresh, userId]);

  return {
    unseen: counts.data ?? noUnseen,
    offer: offer.data,
    markSeen,
    markOfferSeen,
    refresh,
  };
}
