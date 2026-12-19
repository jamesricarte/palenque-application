import axios from "axios";

import { supabase } from "@/src/config/supabaseClient";
import { supabaseFunctions } from "@/src/config/supabaseFunctions";
import type { PickupWindow } from "@/src/features/app/checkout/pickupWindows";
import type { Fulfillment } from "@/src/features/app/ordering/pricing";

type DirectItem = {
  productId: number;
  quantity: number;
  portionGrams: number;
};

export type OrderRequest = {
  vendorId: number;
  fulfillment: Fulfillment;
  directItem?: DirectItem;
};

export type OrderQuote = {
  vendorId: number;
  vendorName: string;
  marketName: string;
  items: {
    productId: number;
    productName: string;
    imagePath: string | null;
    quantity: number;
    portionGrams: number;
    unit: string;
    unitPrice: number;
    basePrice: number;
    subtotal: number;
  }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  quoteKey: string;
};

type PlacedOrder = {
  orderId: number;
  orderNumber: string;
  vendorName: string;
  marketName: string;
  fulfillment: Fulfillment;
  total: number;
};

const requestOrdering = async <Result>(payload: Record<string, unknown>) => {
  const { data, error } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  if (error || !token) throw new Error("Sign in to continue with your order.");

  try {
    const response = await supabaseFunctions.post<Result>(
      "consumer-ordering",
      payload,
      { headers: { Authorization: `Bearer ${token}` }, timeout: 20000 },
    );

    return response.data;
  } catch (requestError) {
    if (axios.isAxiosError<{ error?: string }>(requestError)) {
      if (requestError.response?.status === 401)
        throw new Error("Sign in again to continue with your order.");

      const message = requestError.response?.data?.error;

      if (message) throw new Error(message);
    }

    throw new Error("Check your connection and try again.");
  }
};

export const addBasketItem = (
  productId: number,
  quantity: number,
  portionGrams: number,
) =>
  requestOrdering<{ basketItemId: number }>({
    action: "add",
    productId,
    quantity,
    portionGrams,
  });

export const updateBasketItem = (basketItemId: number, quantity: number) =>
  requestOrdering<{ basketItemId: number }>({
    action: "update",
    basketItemId,
    quantity,
  });

export const getOrderQuote = (request: OrderRequest) =>
  requestOrdering<OrderQuote>({ action: "quote", ...request });

export const placeOrder = (
  request: OrderRequest,
  addressId: number | null,
  checkoutKey: string,
  quote: OrderQuote,
  pickupDate: string | null,
  pickupWindow: PickupWindow | null,
) =>
  requestOrdering<PlacedOrder>({
    action: "place",
    ...request,
    addressId,
    pickupDate,
    pickupWindow,
    checkoutKey,
    quoteKey: quote.quoteKey,
  });
