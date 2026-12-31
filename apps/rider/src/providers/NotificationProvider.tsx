import { createContext, useContext, type PropsWithChildren } from "react";

import { DeliveryOfferBanner } from "@/src/features/notifications/DeliveryOfferBanner";
import { useRiderNotifications } from "@/src/features/notifications/useRiderNotifications";

const NotificationContext = createContext<ReturnType<
  typeof useRiderNotifications
> | null>(null);

export function NotificationProvider({ children }: PropsWithChildren) {
  const notifications = useRiderNotifications();

  return (
    <NotificationContext.Provider value={notifications}>
      {children}
      {notifications.offer ? (
        <DeliveryOfferBanner
          offer={notifications.offer}
          onOpen={() => void notifications.openOffer()}
          onDismiss={notifications.dismissOffer}
        />
      ) : null}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const notifications = useContext(NotificationContext);

  if (!notifications) throw new Error("NotificationProvider is required.");
  return notifications;
}
