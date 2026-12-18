import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { subscribeToApplicationChanges } from "@/services/applicationRealtimeService";
import type {
  ApplicationConnection,
  ApplicationUpdates,
} from "@/types/applicationRealtime";

export function useApplicationUpdates() {
  const auth = useAuth();
  const token = auth.state.status === "authorized" ? auth.state.token : null;

  const [changes, setChanges] = useState<ApplicationUpdates>({
    revision: 0,
    applicationIds: null,
  });
  const [connection, setConnection] =
    useState<ApplicationConnection>("connecting");
  const [notification, setNotification] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const reconnect = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    if (!token) return;

    setNotification(null);

    let active = true;
    let batchTimer: number | undefined;
    let notificationTimer: number | undefined;
    let catchUp = false;
    let insertCount = 0;
    const applicationIds = new Set<number>();

    const scheduleRefresh = (refreshAll = false) => {
      catchUp ||= refreshAll;
      if (batchTimer !== undefined) return;

      batchTimer = window.setTimeout(() => {
        batchTimer = undefined;
        if (!active) return;

        setChanges((previous) => ({
          revision: previous.revision + 1,
          applicationIds: catchUp ? null : [...applicationIds],
        }));
        applicationIds.clear();
        catchUp = false;

        if (insertCount > 0) {
          setNotification(
            insertCount === 1
              ? "New vendor application submitted."
              : `${insertCount} new vendor applications submitted.`,
          );
          window.clearTimeout(notificationTimer);
          notificationTimer = window.setTimeout(() => {
            if (active) setNotification(null);
          }, 5000);
          insertCount = 0;
        }
      }, 250);
    };

    const stop = subscribeToApplicationChanges(token, {
      onChange(change) {
        if (!active) return;

        if (change.id !== null) applicationIds.add(change.id);
        if (change.type === "INSERT") insertCount += 1;
        scheduleRefresh(change.id === null);
      },
      onConnection(status) {
        if (!active) return;

        setConnection(status);
        if (status === "live") scheduleRefresh(true);
      },
    });

    const onVisibility = () => {
      if (document.visibilityState === "visible") scheduleRefresh(true);
    };
    const onOffline = () => setConnection("disconnected");
    const onOnline = () => {
      scheduleRefresh(true);
      reconnect();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);

    return () => {
      active = false;
      stop();
      window.clearTimeout(batchTimer);
      window.clearTimeout(notificationTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, [reconnect, token, attempt]);

  return { changes, connection, notification, reconnect };
}
