export const deliveryFilters = ["All", "Active", "Completed"] as const;

export const deliveryItems = [
  {
    id: "PC-2841",
    status: "Ready for pickup",
    merchant: "Tindahan ni Aling Nena",
    pickup: "Legazpi City Public Market",
    dropoff: "Old Albay District",
    dropoffLocation: "Legazpi City, Albay",
    time: "10:42 AM",
    amount: "₱85.00",
    active: true,
  },
  {
    id: "PC-2838",
    status: "Delivered",
    merchant: "Fresh Harvest Produce",
    pickup: "Legazpi City Public Market",
    dropoff: "Rawis",
    dropoffLocation: "Legazpi City, Albay",
    time: "9:18 AM",
    amount: "₱72.00",
    active: false,
  },
  {
    id: "PC-2834",
    status: "Delivered",
    merchant: "Bayani Meats & Seafood",
    pickup: "Legazpi City Public Market",
    dropoff: "Daraga",
    dropoffLocation: "Albay",
    time: "8:05 AM",
    amount: "₱96.00",
    active: false,
  },
];

export const activeDelivery = deliveryItems[0];
