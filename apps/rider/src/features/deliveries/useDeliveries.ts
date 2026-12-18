import { useState } from "react";

import {
  deliveryFilters,
  deliveryItems,
} from "@/src/features/deliveries/deliveryData";

const useDeliveries = () => {
  const [selectedFilter, setSelectedFilter] =
    useState<(typeof deliveryFilters)[number]>("All");
  const visibleDeliveries = deliveryItems.filter((delivery) => {
    if (selectedFilter === "Active") return delivery.active;
    if (selectedFilter === "Completed") return !delivery.active;

    return true;
  });

  const handleSelectFilter = (filter: (typeof deliveryFilters)[number]) => {
    setSelectedFilter(filter);
  };

  return {
    deliveryFilters,
    selectedFilter,
    visibleDeliveries,
    handleSelectFilter,
  };
};

export default useDeliveries;
