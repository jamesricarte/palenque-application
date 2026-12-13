import { useCallback, useRef, useState } from "react";

export const usePullToRefresh = (
  load: () => Promise<unknown>,
  enabled = true,
) => {
  const refreshInProgress = useRef(false);

  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    if (!enabled || refreshInProgress.current) return;

    refreshInProgress.current = true;
    setRefreshing(true);

    try {
      await load();
    } finally {
      refreshInProgress.current = false;
      setRefreshing(false);
    }
  }, [enabled, load]);

  return { refreshing, handleRefresh };
};
