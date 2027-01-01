import { createContext, useContext, type PropsWithChildren } from "react";

import { DeliveryOfferModal } from "@/src/features/notifications/DeliveryOfferModal";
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
        <DeliveryOfferModal
          key={notifications.offer.key}
          offer={notifications.offer}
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
