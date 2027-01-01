import { useRef } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";

import {
  formatDeliveryTime,
  nextDeliveryActions,
} from "@/src/features/deliveries/deliveryData";
import type { RiderAction } from "@/src/features/deliveries/deliveryActionCopy";
import {
  deliveryDetailKey,
  fetchDeliveryDetail,
} from "@/src/features/deliveries/deliveryDetailQuery";
import { useDeliveryActionConfirmation } from "@/src/features/deliveries/hooks/modals/useDeliveryActionConfirmation";
import { useDeliveryStateContext } from "@/src/providers/DeliveryProvider";

const useDeliveryDetails = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const state = useDeliveryStateContext();
  const actions = useDeliveryActionConfirmation();
  const detail = useQuery({
    queryKey: deliveryDetailKey(state.accountId, id),
    queryFn: ({ signal }) => fetchDeliveryDetail(state.accountId, id, signal),
    enabled: Boolean(state.accountId && id),
    gcTime: 0,
  });
  const delivery = state.accountId ? detail.data ?? undefined : undefined;
  const currentDelivery = useRef(delivery);
  const nextAction = delivery ? nextDeliveryActions[delivery.status] : undefined;
  const timeline = [
    { label: "Accepted", timestamp: delivery?.acceptedAt },
    { label: "Picked up", timestamp: delivery?.pickedUpAt },
    { label: "Delivered", timestamp: delivery?.deliveredAt },
  ].flatMap(({ label, timestamp }) =>
    timestamp ? [{ label, time: formatDeliveryTime(timestamp) }] : [],
  );

  currentDelivery.current = delivery;

  const handleBack = () => router.back();

  const handleAction = (action: RiderAction) => {
    if (!delivery) return;

    actions.request(delivery, action, () => {
      if (
        currentDelivery.current?.id === delivery.id &&
        currentDelivery.current.status === delivery.status
      ) {
        void state.action(delivery.id, action);
      }
    });
  };

  return {
    detailLoading: Boolean(state.accountId) && detail.isPending,
    error: detail.error?.message,
    processing: state.processingId === id,
    actions,
    delivery,
    customerImage: delivery?.customerImage,
    handleBack,
    handleAction,
    nextAction,
    timeline,
  };
};

export default useDeliveryDetails;
