import { useCallback, useRef } from "react";

import type {
  NotificationAudience,
  NotificationClient,
  NotificationDestination,
} from "./types";

export function useOpenNotification(
  client: NotificationClient,
  userId: string | undefined,
  resolve: (
    notification: NotificationDestination,
  ) => Promise<(() => void) | undefined>,
  onUnavailable: (audience?: NotificationAudience) => void,
  onError: () => void,
  refresh: () => void,
) {
  const account = useRef(userId);

  account.current = userId;

  return useCallback(
    async (id: number, audience?: NotificationAudience) => {
      if (!userId) return false;

      try {
        const { data, error } = await client
          .from("notifications")
          .select("id, audience, type, entity_id, read_at")
          .eq("id", id)
          .eq("user_id", userId)
          .maybeSingle();

        if (error) throw error;
        if (account.current !== userId) return false;

        if (!data || (audience && data.audience !== audience)) {
          if (audience) onUnavailable(audience);
          return true;
        }

        const destination = await resolve(data as NotificationDestination);

        if (account.current !== userId) return false;

        if (!data.read_at) {
          const { error: updateError } = await client
            .from("notifications")
            .update({ read_at: new Date().toISOString() })
            .eq("user_id", userId)
            .eq("id", id)
            .is("read_at", null);

          if (updateError) throw updateError;
          refresh();
        }

        if (account.current !== userId) return false;

        if (destination) destination();
        else onUnavailable(data.audience as NotificationAudience);

        return true;
      } catch {
        if (account.current === userId) onError();
        return false;
      }
    },
    [client, onError, onUnavailable, refresh, resolve, userId],
  );
}
