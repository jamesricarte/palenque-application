import { useRef, useState } from "react";

import {
  deliveryActionCopy,
  type RiderAction,
} from "@/src/features/deliveries/deliveryActionCopy";
import type { Delivery } from "@/src/features/deliveries/deliveryData";

type Confirmation = {
  title: string;
  message: string;
  button: string;
  destructive?: boolean;
};

export const useDeliveryActionConfirmation = () => {
  const apply = useRef<(() => void) | null>(null);

  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const dismiss = () => {
    apply.current = null;
    setConfirmation(null);
  };

  const request = (
    delivery: Delivery,
    action: RiderAction,
    onConfirm: () => void,
  ) => {
    if (action === "complete" && delivery.payment !== "Paid") {
      apply.current = null;
      setConfirmation({
        title: "Payment required",
        message: "Record the cash payment before marking this delivery as delivered.",
        button: "OK",
      });
      return;
    }

    apply.current = onConfirm;
    setConfirmation({
      ...deliveryActionCopy[action],
      destructive: action === "decline",
    });
  };

  const confirm = () => {
    const callback = apply.current;

    dismiss();
    callback?.();
  };

  return { confirmation, request, dismiss, confirm };
};
