import { formatPortion } from "@/src/features/app/ordering/pricing";

export const formatOrderPayment = (method: string | null | undefined) => {
  if (method === "cash_on_pickup") return "Cash at pickup";
  if (method === "cash_on_delivery") return "Cash on delivery";
  if (method === "e_payment") return "E-Payment";

  return "Unknown";
};

export const formatOrderUnit = (
  unit: string | null | undefined,
  portionGrams: number,
) =>
  portionGrams > 0
    ? `Per ${formatPortion(portionGrams)} portion`
    : `Per ${unit ?? "unit"}`;

export const formatPickupDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-PH", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
