import { useCallback } from "react";
import { useFocusEffect, useRouter } from "expo-router";

import type { RiderAction } from "@/src/features/deliveries/deliveryActionCopy";
import type { Delivery } from "@/src/features/deliveries/deliveryData";
import { useDeliveryActionConfirmation } from "@/src/features/deliveries/hooks/modals/useDeliveryActionConfirmation";
import useAuth from "@/src/hooks/useAuth";
import { useDeliveryStateContext } from "@/src/providers/DeliveryProvider";

const useDashboard = () => {
  const router = useRouter();
  const auth = useAuth();
  const state = useDeliveryStateContext();
  const actions = useDeliveryActionConfirmation();
  useFocusEffect(
    useCallback(() => {
      void state.refresh();
    }, [state.refresh]),
  );
  const offers = state.deliveries.filter(
    (delivery) => delivery.status === "offered",
  );
  const deliveredToday = state.stats.deliveredToday;
  const activeCount = state.stats.activeCount;

  const handleOpenDelivery = (id: string) => {
    router.push({ pathname: "/deliveries/[id]", params: { id } });
  };

  const handleAction = (delivery: Delivery, action: RiderAction) => {
    actions.request(delivery, action, () => {
      void state.action(delivery.id, action);
    });
  };

  return {
    processingId: state.processingId,
    rider: auth.rider,
    isOnline: state.isOnline && !state.error,
    loading: state.loading,
    error: state.error,
    refresh: () => state.refresh(),
    offers,
    deliveredToday,
    activeCount,
    handleOpenDelivery,
    actions,
    handleAction,
  };
};

export default useDashboard;
