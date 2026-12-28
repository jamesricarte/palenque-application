import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { Alert } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import type {
  Delivery,
  DeliveryStatus,
} from "@/src/features/deliveries/deliveryData";
import { riderApi } from "@/src/config/riderApi";
import useAuth from "@/src/hooks/useAuth";
import { mapDelivery } from "@/src/features/deliveries/mapDelivery";
import { deliveryListKey } from "@/src/features/deliveries/deliveryListQuery";

const useDeliveryState = () => {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const accountId =
    auth.enrolled && auth.hasRiderRole && !auth.isAdmin
      ? auth.session?.user.id
      : undefined;
  const currentAccount = useRef(accountId);
  currentAccount.current = accountId;
  const actionPending = useRef(false);
  const pageOffset = useRef(0);
  const requestVersion = useRef(0);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(false);
  const [error, setError] = useState("");
  const [stats, setStats] = useState({ deliveredToday: 0, activeCount: 0 });
  const [hasMore, setHasMore] = useState(false);
  const refresh = async (append = false) => {
    const account = currentAccount.current;
    const requestId = ++requestVersion.current;
    const isCurrentRequest = () =>
      currentAccount.current === account && requestVersion.current === requestId;

    if (!account) return;

    try {
      const data = await riderApi("list", {
        offset: append ? pageOffset.current : 0,
        limit: 20,
      });
      if (!isCurrentRequest()) return;
      const page = (data.deliveries || []).map(mapDelivery);
      setDeliveries((current) =>
        append
          ? [
              ...current.filter(
                (item) => !page.some((entry: Delivery) => entry.id === item.id),
              ),
              ...page,
            ]
          : page,
      );
      pageOffset.current = append
        ? pageOffset.current + page.length
        : page.length;
      setHasMore(page.length === 20);
      setIsOnline(Boolean(data.rider?.online));
      setStats(data.stats || { deliveredToday: 0, activeCount: 0 });
      setError("");
    } catch (failure) {
      if (!isCurrentRequest()) return;

      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to load deliveries.",
      );
    } finally {
      if (isCurrentRequest()) setLoading(false);
    }
  };

  useEffect(() => {
    requestVersion.current += 1;
    pageOffset.current = 0;
    setDeliveries([]);
    setStats({ deliveredToday: 0, activeCount: 0 });
    setIsOnline(false);
    setHasMore(false);
    setError("");
    setLoading(Boolean(accountId));

    if (accountId) void refresh();

    return () => {
      requestVersion.current += 1;

      if (accountId) {
        queryClient.removeQueries({ queryKey: deliveryListKey(accountId) });
      }
    };
  }, [accountId, queryClient]);

  const action = async (id: string, name: string) => {
    if (!accountId || actionPending.current) return;
    actionPending.current = true;
    setProcessingId(id);
    try {
      await riderApi(name, { deliveryId: Number(id) }, { accountId });
      await refreshAfterUpdate(accountId);
    } catch (failure) {
      Alert.alert(
        "Delivery update",
        failure instanceof Error ? failure.message : "Please try again.",
      );
    } finally {
      actionPending.current = false;
      setProcessingId(null);
    }
  };

  const updateDelivery = (id: string, status: DeliveryStatus) => {
    const names = {
      assigned: "accept",
      declined: "decline",
      picked_up: "pickup",
      delivered: "complete",
      offered: "",
    };
    void action(id, names[status]);
  };

  const setAvailability = async (online: boolean) => {
    if (!accountId) return;

    try {
      await riderApi("availability", { online }, { accountId });
      await refreshAfterUpdate(accountId);
    } catch (failure) {
      Alert.alert(
        "Availability",
        failure instanceof Error ? failure.message : "Please try again.",
      );
    }
  };

  const refreshAfterUpdate = async (account: string) => {
    const queryKey = deliveryListKey(account);

    await queryClient.cancelQueries({ queryKey });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey }),
      currentAccount.current === account ? refresh() : undefined,
    ]);
  };

  const loadDetail = async (id: string) => {
    const account = currentAccount.current;
    try {
      const response = await riderApi("detail", { deliveryId: Number(id) });
      if (currentAccount.current !== account) return;
      const row = response.deliveries?.[0];
      if (row) {
        const delivery = mapDelivery(row);

        setDeliveries((current) => [
          ...current.filter((item) => item.id !== id),
          delivery,
        ]);
        return delivery;
      }
    } catch (failure) {
      if (currentAccount.current !== account) return;

      setError(
        failure instanceof Error ? failure.message : "Unable to load delivery.",
      );
    }
  };

  return {
    processingId,
    stats,
    loadDetail,
    hasMore,
    deliveries,
    loading,
    error,
    isOnline,
    refresh,
    updateDelivery,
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
