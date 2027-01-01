import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Alert } from "react-native";
import {
  useQuery,
  useQueryClient,
  type QueryFilters,
} from "@tanstack/react-query";

import {
  useMarketplaceBroadcast,
  type MarketplaceChange,
} from "@palenque/native-notifications";
import { riderApi } from "@/src/config/riderApi";
import { supabase } from "@/src/config/supabaseClient";
import type { RiderAction } from "@/src/features/deliveries/deliveryActionCopy";
import type { Delivery } from "@/src/features/deliveries/deliveryData";
import { deliveryListKey } from "@/src/features/deliveries/deliveryListQuery";
import { mapDelivery } from "@/src/features/deliveries/mapDelivery";
import useAuth from "@/src/hooks/useAuth";

const dashboardKey = (accountId: string | undefined) =>
  [...deliveryListKey(accountId), "dashboard"] as const;
const emptyStats = { deliveredToday: 0, activeCount: 0 };

const useDeliveryState = () => {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const accountId =
    !auth.loading && auth.enrolled && auth.hasRiderRole && !auth.isAdmin
      ? auth.session?.user.id
      : undefined;
  const currentAccount = useRef(accountId);
  const pendingAction = useRef<{ accountId: string; deliveryId: string } | null>(
    null,
  );

  const [processing, setProcessing] = useState(pendingAction.current);

  currentAccount.current = accountId;

  const dashboard = useQuery({
    queryKey: dashboardKey(accountId),
    enabled: Boolean(accountId),
    queryFn: async ({ signal }) => {
      const response = await riderApi(
        "list",
        { status: "offered", limit: 20 },
        { accountId, signal },
      );

      return {
        deliveries: (response.deliveries ?? []).map(mapDelivery) as Delivery[],
        isOnline: Boolean(response.rider?.online),
        stats: response.stats ?? emptyStats,
      };
    },
  });

  const refreshDeliveries = useCallback(
    async (change?: MarketplaceChange) => {
      if (!accountId) return;

      const filters: QueryFilters = {
        queryKey: deliveryListKey(accountId),
      };

      if (change && !change.allDetails) {
        const affectedIds = new Set(change.detailIds);

        filters.predicate = ({ queryKey }) => {
          const scope = queryKey[2];

          return (
            (scope !== "detail" && scope !== "offer") ||
            affectedIds.has(Number(queryKey[3]))
          );
        };
      }

      await queryClient.cancelQueries(filters);
      if (currentAccount.current === accountId) {
        await queryClient.invalidateQueries(filters);
      }
    },
    [accountId, queryClient],
  );

  useMarketplaceBroadcast(supabase, "rider", accountId, refreshDeliveries);

  useEffect(() => {
    if (!accountId) return;

    return () => {
      queryClient.removeQueries({ queryKey: deliveryListKey(accountId) });
    };
  }, [accountId, queryClient]);

  const refresh = useCallback(() => {
    if (!accountId) return;

    return queryClient.invalidateQueries({
      queryKey: dashboardKey(accountId),
      exact: true,
    });
  }, [accountId, queryClient]);

  const action = async (
    id: string,
    name: RiderAction,
    onError?: (failure: unknown) => void,
  ) => {
    if (!accountId || pendingAction.current?.accountId === accountId) {
      return false;
    }

    const request = { accountId, deliveryId: id };

    pendingAction.current = request;
    setProcessing(request);

    try {
      await riderApi(name, { deliveryId: Number(id) }, { accountId });
      await refreshDeliveries({ detailIds: [Number(id)] });
      return currentAccount.current === accountId;
    } catch (failure) {
      if (currentAccount.current !== accountId) return false;

      if (onError) onError(failure);
      else {
        Alert.alert(
          "Delivery update",
          failure instanceof Error ? failure.message : "Please try again.",
        );
      }

      await refreshDeliveries({ detailIds: [Number(id)] });
      return false;
    } finally {
      if (pendingAction.current === request) {
        pendingAction.current = null;
        setProcessing(null);
      }
    }
  };

  const setAvailability = async (online: boolean) => {
    if (!accountId) return;

    try {
      await riderApi("availability", { online }, { accountId });
      await refreshDeliveries();
    } catch (failure) {
      if (currentAccount.current === accountId) {
        Alert.alert(
          "Availability",
          failure instanceof Error ? failure.message : "Please try again.",
        );
      }
    }
  };

  return {
    accountId,
    processingId:
      processing?.accountId === accountId ? processing?.deliveryId : undefined,
    stats: dashboard.data?.stats ?? emptyStats,
    deliveries: dashboard.data?.deliveries ?? [],
    loading: Boolean(accountId) && dashboard.isPending,
    error: dashboard.error?.message ?? "",
    isOnline: dashboard.data?.isOnline ?? false,
    refresh,
    action,
    setAvailability,
  };
};

const DeliveryContext = createContext<ReturnType<
  typeof useDeliveryState
> | null>(null);

export const DeliveryProvider = ({ children }: { children: ReactNode }) => {
  const state = useDeliveryState();
  return (
    <DeliveryContext.Provider value={state}>
      {children}
    </DeliveryContext.Provider>
  );
};

export const useDeliveryStateContext = () => {
  const state = useContext(DeliveryContext);
  if (!state) throw new Error("DeliveryProvider is required");
  return state;
};
