import {
  createContext,
  useCallback,
  useContext,
  type PropsWithChildren,
} from "react";
import { useRootNavigationState, useRouter, useSegments } from "expo-router";
import {
  useNotificationFeed,
  useOpenNotification,
  usePushPreferences,
  usePushResponses,
  type NotificationAudience,
} from "@palenque/native-notifications";

import { supabase } from "@/src/config/supabaseClient";
import { hasCompleteProfile } from "@/src/features/auth/phoneAuth";
import { useNotificationDestination } from "@/src/features/notifications/useNotificationDestination";
import { useAuth } from "@/src/hooks/useAuth";
import { useSnackbar } from "@/src/hooks/useSnackbar";

function useMobileNotifications() {
  const auth = useAuth();
  const router = useRouter();
  const snackbar = useSnackbar();
  const segments: readonly string[] = useSegments();
  const navigation = useRootNavigationState();
  const userId =
    !auth.isLoading &&
    !auth.profileError &&
    !auth.requiresPhoneVerification &&
    !auth.roles?.includes("admin") &&
    hasCompleteProfile(auth.user) &&
    (auth.roles?.includes("consumer") || auth.roles?.includes("vendor"))
      ? auth.session?.user.id
      : undefined;

  const feed = useNotificationFeed(supabase, userId, false);
  const push = usePushPreferences(supabase, "mobile", userId);
  const resolve = useNotificationDestination(userId, auth.roles);

  const onUnavailable = useCallback(
    (audience?: NotificationAudience) => {
      if (audience === "vendor" && auth.roles?.includes("vendor")) {
        router.navigate("/(app)/(vendor-tabs)/notifications");
      } else if (auth.roles?.includes("consumer")) {
        router.navigate("/(app)/(consumer-tabs)/notifications");
      }
    },
    [auth.roles, router],
  );
  const onError = useCallback(() => {
    snackbar.showSnackbar("Couldn’t open this notification. Try again.");
  }, [snackbar]);
  const open = useOpenNotification(
    supabase,
    userId,
    resolve,
    onUnavailable,
    onError,
    feed.refresh,
  );
  const openNotification = useCallback(
    async (id: number, audience?: NotificationAudience) => {
      await open(id, audience);
    },
    [open],
  );

  usePushResponses(
    userId,
    Boolean(navigation?.key) && segments[0] === "(app)",
    open,
    feed.refresh,
  );

  return {
    unseen: feed.unseen,
    markSeen: feed.markSeen,
    openNotification,
    push,
  };
}

const NotificationContext = createContext<ReturnType<
  typeof useMobileNotifications
> | null>(null);

export function NotificationProvider({ children }: PropsWithChildren) {
  const notifications = useMobileNotifications();

  return (
    <NotificationContext.Provider value={notifications}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const notifications = useContext(NotificationContext);

  if (!notifications) throw new Error("NotificationProvider is required.");
  return notifications;
}
