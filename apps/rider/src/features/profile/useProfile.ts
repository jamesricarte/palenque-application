import { useState } from "react";
import { useProfilePhoto } from "@/src/features/profile/useProfilePhoto";
import { useDeliveryStateContext } from "@/src/providers/DeliveryProvider";
import useAuth from "@/src/hooks/useAuth";

const useProfile = () => {
  const auth = useAuth();
  const deliveries = useDeliveryStateContext();
  const photo = useProfilePhoto();

  const [showSignOut, setShowSignOut] = useState(false);

  return {
    rider: auth.rider,
    photo,
    isOnline: deliveries.isOnline,
    setAvailability: deliveries.setAvailability,
    showSignOut,
    openSignOut: () => setShowSignOut(true),
    closeSignOut: () => setShowSignOut(false),
  };
};

export default useProfile;
