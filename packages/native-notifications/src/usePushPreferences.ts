import * as Notifications from "expo-notifications";
import { AppState, Linking } from "react-native";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  isAndroidPush,
  optInKey,
  pushOperation,
  registerInstallation,
  unregisterInstallation,
} from "./pushInstallation";
import { notificationStorage } from "./storage";
import type { NotificationApplication, NotificationClient } from "./types";

const initial = {
  optedIn: false,
  enabled: false,
  pending: false,
  permissionRequired: false,
  error: null as string | null,
};
const retryDelay = 30_000;

export function usePushPreferences(
  client: NotificationClient,
  application: NotificationApplication,
  userId: string | undefined,
) {
  const account = useRef(userId);
  const syncing = useRef<Promise<void> | null>(null);
  const retry = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [state, setState] = useState(initial);

  account.current = userId;

  const sync = useCallback(
    (choice?: boolean): Promise<void> => {
      if (!isAndroidPush || !userId || account.current !== userId) {
        return Promise.resolve();
      }

      if (syncing.current) {
        return choice === undefined
          ? syncing.current
          : syncing.current.then(() => sync(choice));
      }

      clearTimeout(retry.current);
      setState((current) => ({ ...current, pending: true }));
      const operation = pushOperation(async () => {
        const { data } = await client.auth.getSession();

        if (data.session?.user.id !== userId || account.current !== userId)
          return;

        let wantsPush =
          (await notificationStorage.get(optInKey(userId))) === "yes";

        if (choice !== undefined) {
          await notificationStorage.set(
            optInKey(userId),
            choice ? "yes" : "no",
          );
          wantsPush = choice;
        }

        if (account.current === userId) {
          setState((current) => ({ ...current, optedIn: wantsPush }));
        }

        if (!wantsPush) {
          await unregisterInstallation(client, application);

          if (account.current === userId) setState(initial);
          return;
        }

        const result = await registerInstallation(
          client,
          application,
          userId,
          choice === true,
        );

        if (account.current === userId)
          setState({ ...result, optedIn: true, pending: false });
      })
        .catch(() => {
          if (account.current !== userId) return;

          setState((current) => ({
            ...current,
            enabled: false,
            pending: false,
            error: "Couldn’t update push notifications. Palenque will retry.",
          }));
          retry.current = setTimeout(() => {
            if (AppState.currentState === "active") void sync();
          }, retryDelay);
        })
        .finally(() => {
          if (syncing.current === operation) syncing.current = null;
        });

      syncing.current = operation;
      return operation;
    },
    [application, client, userId],
  );

  useEffect(() => {
    syncing.current = null;
    setState(initial);
    if (!isAndroidPush || !userId) return;

    void sync();
    const appState = AppState.addEventListener("change", (next) => {
      if (next === "active") void sync();
    });
    const token = Notifications.addPushTokenListener(() => void sync());

    return () => {
      clearTimeout(retry.current);
      appState.remove();
      token.remove();
    };
  }, [sync, userId]);

  return {
    ...state,
    supported: isAndroidPush,
    setEnabled: sync,
    openSettings: () => {
      if (!isAndroidPush) return;
      void Linking.openSettings().catch(() => {
        setState((current) => ({
          ...current,
          error: "Open Android settings to change notification permissions.",
        }));
      });
    },
  };
}
