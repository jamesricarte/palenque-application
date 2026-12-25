import { useState } from "react";
import { useDeliveryStateContext } from "@/src/providers/DeliveryProvider";
import useAuth from "@/src/hooks/useAuth";

const useProfile = () => {
  const auth = useAuth();
  const deliveries = useDeliveryStateContext();

  const [showSignOut, setShowSignOut] = useState(false);

  return {
    rider: auth.rider,
    isOnline: deliveries.isOnline,
    setAvailability: deliveries.setAvailability,
    showSignOut,
    openSignOut: () => setShowSignOut(true),
    closeSignOut: () => setShowSignOut(false),
  };
};

export default useProfile;
