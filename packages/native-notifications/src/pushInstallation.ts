import Constants from "expo-constants";
import * as Crypto from "expo-crypto";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { notificationStorage } from "./storage";
import type { NotificationApplication, NotificationClient } from "./types";

const channelId = "marketplace";
let operations: Promise<unknown> = Promise.resolve();

export const isAndroidPush = Platform.OS === "android";
export const optInKey = (userId: string) => `notifications.push.${userId}`;

if (isAndroidPush) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export function pushOperation<Result>(operation: () => Promise<Result>) {
  const result = operations.then(operation);
  operations = result.catch(() => undefined);
  return result;
}

async function getInstallation(create: boolean) {
  const key = "notifications.installation";
  const saved = await notificationStorage.get(key);

  if (saved) {
    return JSON.parse(saved) as {
      installation_id: string;
      installation_secret: string;
    };
  }
  if (!create) return null;

  const installation = {
    installation_id: Crypto.randomUUID(),
    installation_secret: Crypto.randomUUID(),
  };

  await notificationStorage.set(key, JSON.stringify(installation));
  return installation;
}

export async function unregisterInstallation(
  client: NotificationClient,
  application: NotificationApplication,
) {
  const installation = await getInstallation(false);

  if (!installation) return;

  const { error } = await client.rpc("unregister_mobile_push_device", {
    ...installation,
    application,
  });

  if (error) throw new Error("Couldn’t disable push notifications. Try again.");
}

export async function registerInstallation(
  client: NotificationClient,
  application: NotificationApplication,
  userId: string,
  requestPermission: boolean,
) {
  await Notifications.setNotificationChannelAsync(channelId, {
    name: application === "rider" ? "Delivery requests" : "Palenque updates",
    importance: Notifications.AndroidImportance.HIGH,
  });

  let permission = await Notifications.getPermissionsAsync();

  if (!permission.granted && permission.canAskAgain && requestPermission) {
    permission = await Notifications.requestPermissionsAsync();
  }

  const channel = await Notifications.getNotificationChannelAsync(channelId);
  const channelBlocked =
    channel?.importance === Notifications.AndroidImportance.NONE;

  if (!permission.granted || channelBlocked) {
    await unregisterInstallation(client, application);
    return {
      enabled: false,
      permissionRequired: true,
      error:
        "Allow Palenque notifications in Android settings to receive alerts.",
    };
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  if (typeof projectId !== "string" || !projectId) {
    throw new Error(
      "This build is missing its Expo push project configuration.",
    );
  }

  const installation = await getInstallation(true);
  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  const { data: auth } = await client.auth.getSession();

  if (auth.session?.user.id !== userId || !installation) {
    throw new Error("The signed-in account changed. Try again.");
  }

  const { error } = await client.rpc("register_mobile_push_device", {
    ...installation,
    application,
    eas_project_id: projectId,
    expo_push_token: token.data,
  });

  if (error)
    throw new Error("Couldn’t register push notifications. Try again.");

  return {
    enabled: true,
    permissionRequired: false,
    error: null,
  };
}

export async function signOutWithPushCleanup(
  client: NotificationClient,
  application: NotificationApplication,
  options?: { scope: "local" },
) {
  return pushOperation(async () => {
    if (isAndroidPush) {
      await unregisterInstallation(client, application);
      await Promise.allSettled([
        Notifications.dismissAllNotificationsAsync(),
        Notifications.cancelAllScheduledNotificationsAsync(),
        Notifications.clearLastNotificationResponseAsync(),
      ]);
    }

    return client.auth.signOut(options);
  });
}
