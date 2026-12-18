import { useState } from "react";
import { useRouter } from "expo-router";

import { dashboardStats } from "@/src/features/dashboard/dashboardData";
import { activeDelivery } from "@/src/features/deliveries/deliveryData";
import useAuth from "@/src/hooks/useAuth";

const useDashboard = () => {
  const router = useRouter();
  const auth = useAuth();
  const [isOnline, setIsOnline] = useState(true);
  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12
      ? "Good morning"
      : currentHour < 18
        ? "Good afternoon"
        : "Good evening";

  const handleToggleAvailability = () => {
    setIsOnline((currentValue) => !currentValue);
  };

  const handleOpenDeliveries = () => {
    router.push("/(tabs)/deliveries");
  };

  return {
    greeting,
    isOnline,
    rider: auth.rider,
    stats: dashboardStats,
    activeDelivery,
    handleToggleAvailability,
    handleOpenDeliveries,
  };
};

export default useDashboard;
