import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";

import {
  formatDeliveryTime,
  nextDeliveryActions,
} from "@/src/features/deliveries/deliveryData";
import type { RiderAction } from "@/src/features/deliveries/deliveryActionCopy";
import { useDeliveryActionConfirmation } from "@/src/features/deliveries/hooks/modals/useDeliveryActionConfirmation";
import useAuth from "@/src/hooks/useAuth";
import { useDeliveryStateContext } from "@/src/providers/DeliveryProvider";

const useDeliveryDetails = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const auth = useAuth();
  const state = useDeliveryStateContext();
  const actions = useDeliveryActionConfirmation();
  const delivery = state.deliveries.find((item) => item.id === id);
  const riderId = auth.enrolled ? auth.session?.user.id : undefined;

  const [detailLoading, setDetailLoading] = useState(true);
  const [detailAvatar, setDetailAvatar] = useState<{ id: string; url?: string }>();

  useEffect(() => {
    if (!riderId) return;

    let active = true;

    setDetailLoading(true);
    void state.loadDetail(id).then((result) => {
      if (!active) return;

      setDetailAvatar({ id, url: result?.customerImage });
      setDetailLoading(false);
    });

    return () => {
      active = false;
    };
  }, [id, riderId]);
  const nextAction = delivery ? nextDeliveryActions[delivery.status] : undefined;
  const timeline = [
    { label: "Accepted", timestamp: delivery?.acceptedAt },
    { label: "Picked up", timestamp: delivery?.pickedUpAt },
    { label: "Delivered", timestamp: delivery?.deliveredAt },
  ].flatMap(({ label, timestamp }) =>
    timestamp ? [{ label, time: formatDeliveryTime(timestamp) }] : [],
  );

  const handleBack = () => router.back();

  const handleAction = (action: RiderAction) => {
    if (!delivery) return;

    actions.request(delivery, action, () => {
      void state.action(delivery.id, action);
    });
  };

  return {
    detailLoading,
    error: state.error,
    processing: state.processingId === id,
    actions,
    delivery: riderId ? delivery : undefined,
    customerImage: detailAvatar?.id === id ? detailAvatar.url : undefined,
    handleBack,
    handleAction,
    nextAction,
    timeline,
  };
};

export default useDeliveryDetails;
