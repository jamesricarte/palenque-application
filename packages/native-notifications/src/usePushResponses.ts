import * as Notifications from "expo-notifications";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { isAndroidPush } from "./pushInstallation";

export function usePushResponses(
  userId: string | undefined,
  ready: boolean,
  openNotification: (id: number) => Promise<boolean>,
  refresh: () => void,
) {
  const [response, setResponse] =
    useState<Notifications.NotificationResponse | null>(null);
  const handled = useRef(new Set<string>());
  const inProgress = useRef(new Set<string>());

  const refreshFeed = useRef(refresh);

  refreshFeed.current = refresh;

  useLayoutEffect(() => {
    if (!isAndroidPush) return;

    const received = Notifications.addNotificationReceivedListener(() =>
      refreshFeed.current(),
    );
    const clicked = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        setResponse(response);
      },
    );
    const initialResponse = Notifications.getLastNotificationResponse();

    if (initialResponse) setResponse(initialResponse);

    return () => {
      received.remove();
      clicked.remove();
    };
  }, []);

  useEffect(() => {
    if (!userId || !ready || !response) return;

    const identifier = response.notification.request.identifier;

    const id = Number(
      response.notification.request.content.data?.notificationId,
    );
    const validId = Number.isSafeInteger(id) && id > 0;
    const key = validId ? String(id) : identifier;

    if (handled.current.has(key) || inProgress.current.has(key)) return;
    inProgress.current.add(key);

    void (validId ? openNotification(id) : Promise.resolve(true))
      .then((complete) => {
        if (!complete) return;
        handled.current.add(key);
        setResponse((current) => (current === response ? null : current));
        if (
          Notifications.getLastNotificationResponse()?.notification.request
            .identifier === identifier
        ) {
          void Notifications.clearLastNotificationResponseAsync().catch(
            () => {},
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        inProgress.current.delete(key);
      });
  }, [openNotification, ready, response, userId]);
}
