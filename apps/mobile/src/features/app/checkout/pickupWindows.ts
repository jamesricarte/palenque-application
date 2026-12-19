export const pickupWindows = [
  { value: "06:00-09:00", label: "6:00 AM – 9:00 AM" },
  { value: "09:00-12:00", label: "9:00 AM – 12:00 PM" },
  { value: "13:00-15:00", label: "1:00 PM – 3:00 PM" },
] as const;

export type PickupWindow = (typeof pickupWindows)[number]["value"];

export const getPickupWindowLabel = (value: string) =>
  pickupWindows.find((window) => window.value === value)?.label ?? value;
