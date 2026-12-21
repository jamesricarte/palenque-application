export type RiderAction = "accept" | "decline" | "pickup" | "paid" | "complete";

export const deliveryActionCopy: Record<
  RiderAction,
  { title: string; message: string; button: string }
> = {
  accept: {
    title: "Accept delivery?",
    message: "This delivery will be assigned to you.",
    button: "Accept delivery",
  },
  decline: {
    title: "Decline delivery?",
    message: "This request will no longer appear in your deliveries.",
    button: "Decline delivery",
  },
  pickup: {
    title: "Confirm pickup?",
    message: "Confirm that you have collected the order from the vendor.",
    button: "Mark picked up",
  },
  paid: {
    title: "Confirm cash received?",
    message: "Only confirm after receiving the full order payment.",
    button: "Payment received",
  },
  complete: {
    title: "Confirm delivery?",
    message: "Confirm that the customer has received the order.",
    button: "Mark delivered",
  },
};
