import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { notificationStorage } from "./storage";
import type {
  NotificationAudience,
  NotificationClient,
  NotificationRecord,
} from "./types";

const audiences = ["consumer", "vendor", "rider"] as const;
const noUnseen = { consumer: 0, vendor: 0, rider: 0 };
const seenKey = (userId: string, audience: NotificationAudience) =>
  `notifications.seen.${userId}.${audience}`;
const countKey = (userId: string | undefined) =>
  ["notifications", userId, "counts"] as const;

export function useNotificationFeed(
  client: NotificationClient,
  userId: string | undefined,
  rider: boolean,
) {
  const queryClient = useQueryClient();
  const currentAccount = useRef(userId);
  const seenWrites = useRef(Promise.resolve());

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
          if (audience === "rider") return [audience, 0] as const;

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

      return Object.fromEntries(countsByAudience) as typeof noUnseen;
    },
  });

  const offer = useQuery({
    queryKey: ["notifications", userId, "latest-offer"],
    enabled: Boolean(userId) && rider,
    queryFn: async () => {
      if (!userId) return null;

      const last = Number(await notificationStorage.get(seenKey(userId, "rider")));
      const { data, error } = await client
        .from("notifications")
        .select(
          "id, audience, type, title, body, entity_id, read_at, created_at",
        )
        .eq("user_id", userId)
        .eq("audience", "rider")
        .gt("id", last)
        .is("read_at", null)
        .gte("created_at", new Date(Date.now() - 15 * 60_000).toISOString())
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data as NotificationRecord | null;
    },
  });

  const markSeen = useCallback(
    (audience: NotificationAudience, latestId: number) => {
      if (!userId) return Promise.resolve();

      const operation = seenWrites.current.then(async () => {
        const key = seenKey(userId, audience);
        const previous = Number(await notificationStorage.get(key));

        if (previous >= latestId) return;

        await notificationStorage.set(key, String(latestId));

        if (currentAccount.current === userId) {
          void queryClient.invalidateQueries({
            queryKey: audience === "rider"
              ? ["notifications", userId, "latest-offer"]
              : countKey(userId),
          });
        }
      });

      seenWrites.current = operation.catch(() => undefined);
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
    refresh,
  };
}
