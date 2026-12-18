export type Fulfillment = "pickup" | "delivery";

const moneyFormat = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

export const formatMoney = (amount: number) => moneyFormat.format(amount);

export const formatPortion = (grams: number) =>
  grams === 1000 ? "1 kg" : `${grams.toLocaleString("en-PH")} g`;

export const roundMoney = (amount: number) =>
  Math.round((amount + Number.EPSILON) * 100) / 100;

export const getBaseWeightGrams = (unit: string) => {
  const normalized = unit.toLowerCase().replace(/\s+/g, "");

  if (normalized === "kg" || normalized === "1kg") return 1000;
  if (normalized === "500g") return 500;

  return null;
};

export const getPortionPrice = (
  basePrice: number,
  unit: string,
  portionGrams: number,
) => {
  const baseWeight = getBaseWeightGrams(unit);

  return portionGrams > 0 && baseWeight
    ? Math.round((Math.round(basePrice * 100) * portionGrams) / baseWeight) / 100
    : roundMoney(basePrice);
};

export const getDeliveryFee = (fulfillment: Fulfillment) =>
  fulfillment === "delivery" ? 50 : 0;
