import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import type { NotificationAudience, NotificationClient } from "./types";

const refreshDelayMs = 100;

export type MarketplaceChange = {
  detailIds?: number[];
  pendingCountChanged?: boolean;
  allDetails?: boolean;
};

function readMarketplaceChange(payload: unknown): MarketplaceChange {
  if (!payload || typeof payload !== "object") return {};

  const data = payload as Record<string, unknown>;

  return {
    detailIds: Array.isArray(data.detailIds)
      ? data.detailIds.filter(
          (id): id is number => Number.isSafeInteger(id) && id > 0,
        )
      : undefined,
    pendingCountChanged: data.pendingCountChanged === true,
    allDetails: data.allDetails === true,
  };
}

export function useMarketplaceBroadcast(
  client: NotificationClient,
  audience: NotificationAudience,
  userId: string | undefined,
  onChange: (change?: MarketplaceChange) => void,
) {
  const topic = userId ? `marketplace:${audience}:${userId}` : undefined;
  const latest = useRef({ topic, onChange });
  const pendingRemovals = useRef(new Map<string, Promise<unknown>>());

  latest.current = { topic, onChange };

  useEffect(() => {
    if (!topic) return;

    const removals = pendingRemovals.current;
    let active = true;
    let channel: ReturnType<NotificationClient["channel"]> | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let catchUp = false;
    let pendingCountChanged = false;
    let allDetails = false;
    const detailIds = new Set<number>();

    const scheduleRefresh = (change?: MarketplaceChange) => {
      if (!active) return;

      if (change) {
        change.detailIds?.forEach((id) => detailIds.add(id));
        pendingCountChanged ||= change.pendingCountChanged === true;
        allDetails ||= change.allDetails === true;
      } else {
        catchUp = true;
      }

      if (timer !== undefined) return;

      timer = setTimeout(() => {
        timer = undefined;
        const nextChange = catchUp
          ? undefined
          : { detailIds: [...detailIds], pendingCountChanged, allDetails };

        catchUp = false;
        pendingCountChanged = false;
        allDetails = false;
        detailIds.clear();

        if (active && latest.current.topic === topic) {
          latest.current.onChange(nextChange);
        }
      }, refreshDelayMs);
    };

    void (async () => {
      await removals.get(topic);
      if (!active) return;

      channel = client
        .channel(topic, { config: { private: true } })
        .on("broadcast", { event: "changed" }, ({ payload }) => {
          scheduleRefresh(readMarketplaceChange(payload));
        })
        .subscribe((status) => {
          if (status === "SUBSCRIBED") scheduleRefresh();
        });
    })();

    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") scheduleRefresh();
    });

    return () => {
      active = false;
      if (timer !== undefined) clearTimeout(timer);
      appState.remove();

      if (channel) {
        const removal = client.removeChannel(channel).catch(() => undefined);

        removals.set(topic, removal);
        void removal.then(() => {
          if (removals.get(topic) === removal) removals.delete(topic);
        });
      }
    };
  }, [client, topic]);
}
