import { Alert } from "react-native";
import { supabase } from "@/src/config/supabaseClient";
import { useDeliveryStateContext } from "@/src/providers/DeliveryProvider";
import useAuth from "@/src/hooks/useAuth";

const useProfile = () => {
  const auth = useAuth();
  const deliveries = useDeliveryStateContext();

  return {
    rider: auth.rider,
    isOnline: deliveries.isOnline,
    setAvailability: deliveries.setAvailability,
    logout: async () => {
      await deliveries.setAvailability(false);
      const result = await supabase.auth.signOut();
      if (result.error) Alert.alert("Sign out", result.error.message);
    },
  };
};

export default useProfile;
