import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import {
  fetchNotifications,
  type InboxAudience,
  type NotificationFilter,
} from "@/src/features/app/notifications/notificationQueries";
import { useAuth } from "@/src/hooks/useAuth";
import { usePullToRefresh } from "@/src/hooks/usePullToRefresh";
import { useScreenFocus } from "@/src/hooks/useScreenFocus";
import { useNotifications as useNotificationProvider } from "@/src/providers/NotificationProvider";

const filters = ["All", "Unread"] as const;

function useNotificationQuery({
  userId,
  audience,
  filter,
  focused,
}: {
  userId: string | undefined;
  audience: InboxAudience;
  filter: NotificationFilter;
  focused: boolean;
}) {
  return useInfiniteQuery({
    queryKey: ["notifications", userId, audience, filter],
    enabled: Boolean(userId) && focused,
    initialPageParam: null as number | null,
    queryFn: ({ pageParam, signal }) => {
      if (!userId) throw new Error("You must sign in to view notifications.");

      return fetchNotifications({
        userId,
        audience,
        filter,
        cursor: pageParam,
        signal,
      });
    },
    getNextPageParam: (page) => page.nextCursor,
  });
}

export function useNotifications(audience: InboxAudience) {
  const auth = useAuth();
  const notifications = useNotificationProvider();
  const focused = useScreenFocus();
  const userId = auth.session?.user.id;
  const markSeen = notifications.markSeen;
  const opening = useRef(false);

  const [filter, setFilter] = useState<NotificationFilter>("All");

  const all = useNotificationQuery({
    userId,
    audience,
    filter: "All",
    focused,
  });
  const unread = useNotificationQuery({
    userId,
    audience,
    filter: "Unread",
    focused: focused && filter === "Unread",
  });
  const current = filter === "All" ? all : unread;
  const latestId = all.data?.pages[0]?.rows[0]?.id;

  useEffect(() => {
    if (!focused || latestId === undefined) return;

    const markCurrent = () => {
      void markSeen(audience, latestId).catch(() => {});
    };

    if (AppState.currentState === "active") markCurrent();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") markCurrent();
    });

    return () => subscription.remove();
  }, [audience, focused, latestId, markSeen]);

  const loading = auth.isLoading || (Boolean(userId) && current.isPending);
  const refresh = usePullToRefresh(
    filter === "Unread"
      ? () => Promise.all([all.refetch(), unread.refetch()])
      : all.refetch,
    !loading && Boolean(userId),
  );

  return {
    filters,
    filter,
    setFilter,
    notifications: current.data?.pages.flatMap((page) => page.rows) ?? [],
    loading,
    requiresSignIn: !auth.isLoading && !userId,
    hasData: current.data !== undefined,
    loadError: current.isError && !current.isFetchNextPageError,
    pageError: current.isFetchNextPageError,
    hasMore: current.hasNextPage,
    loadingMore: current.isFetchingNextPage,
    refreshing: refresh.refreshing,
    refresh: refresh.handleRefresh,
    loadMore: () => {
      if (current.hasNextPage && !current.isFetching) {
        void current.fetchNextPage({ cancelRefetch: false });
      }
    },
    openNotification: (id: number) => {
      if (opening.current) return;

      opening.current = true;
      void notifications.openNotification(id, audience).finally(() => {
        opening.current = false;
      });
    },
  };
}
