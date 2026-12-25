import { hasAuthenticatedRole } from "../_shared/sessionClaims.ts";

type OrderingClient = {
  auth: {
    getUser: (token: string) => Promise<{
      data: { user: { id: string } | null };
      error: unknown;
    }>;
  };
  rpc: (
    name: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{
    data: unknown;
    error: { code?: string; message: string } | null;
  }>;
};

const responseHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
  "Content-Type": "application/json",
};

const respond = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: responseHeaders });

const isInteger = (
  value: unknown,
  min: number,
  max = Number.MAX_SAFE_INTEGER,
) =>
  typeof value === "number" &&
  Number.isSafeInteger(value) &&
  value >= min &&
  value <= max;

const isQuantity = (value: unknown, min: number) =>
  isInteger(value, min, 2147483647);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isUuid = (value: unknown) =>
  typeof value === "string" &&
  /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);

const getOperation = (payload: Record<string, unknown>, userId: string) => {
  const { action, productId, quantity, portionGrams } = payload;
  const basketItemId = payload.basketItemId ?? payload.cartItemId;
  const {
    vendorId,
    fulfillment,
    directItem,
    addressId,
    pickupDate,
    pickupWindow,
    checkoutKey,
    quoteKey,
  } = payload;

  if (
    action === "add" &&
    isInteger(productId, 1) &&
    isQuantity(quantity, 1) &&
    isQuantity(portionGrams, 0)
  ) {
    return {
      name: "change_consumer_cart",
      args: {
        shopper_id: userId,
        requested_product_id: productId,
        requested_quantity: quantity,
        requested_grams: portionGrams,
      },
    };
  }

  if (
    action === "update" &&
    isInteger(basketItemId, 1) &&
    isQuantity(quantity, 0)
  ) {
    return {
      name: "change_consumer_cart",
      args: {
        shopper_id: userId,
        requested_cart_item_id: basketItemId,
        requested_quantity: quantity,
      },
    };
  }

  if (
    (action !== "quote" && action !== "place") ||
    !isInteger(vendorId, 1) ||
    (fulfillment !== "pickup" && fulfillment !== "delivery") ||
    (directItem !== undefined &&
      (!isObject(directItem) ||
        !isInteger(directItem.productId, 1) ||
        !isQuantity(directItem.quantity, 1) ||
        !isQuantity(directItem.portionGrams, 0)))
  )
    return null;

  const args = {
    shopper_id: userId,
    requested_vendor_id: vendorId,
    requested_fulfillment: fulfillment,
    ...(isObject(directItem) && {
      direct_product_id: directItem.productId,
      direct_quantity: directItem.quantity,
      direct_grams: directItem.portionGrams,
    }),
  };

  if (action === "quote") return { name: "quote_consumer_order", args };

  if (
    !isUuid(checkoutKey) ||
    typeof quoteKey !== "string" ||
    !/^[\da-f]{64}$/.test(quoteKey) ||
    (addressId !== null && !isInteger(addressId, 1)) ||
    (fulfillment === "pickup" &&
      (typeof pickupDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(pickupDate))) ||
    (fulfillment === "pickup" &&
      !["06:00-09:00", "09:00-12:00", "13:00-15:00"].includes(
        String(pickupWindow),
      )) ||
    (fulfillment === "delivery" && (pickupDate != null || pickupWindow != null))
  )
    return null;

  return {
    name: "place_consumer_order",
    args: {
      ...args,
      requested_address_id: addressId,
      requested_checkout_key: checkoutKey,
      expected_quote_key: quoteKey,
      direct_product_id: isObject(directItem) ? directItem.productId : null,
      direct_quantity: isObject(directItem) ? directItem.quantity : null,
      direct_grams: isObject(directItem) ? directItem.portionGrams : 0,
      requested_pickup_date: pickupDate ?? null,
      requested_pickup_window: pickupWindow ?? null,
    },
  };
};

export const createConsumerOrderingHandler =
  (admin: OrderingClient) => async (request: Request) => {
    if (request.method === "OPTIONS") return respond({ ok: true });
    if (request.method !== "POST") {
      return respond({ error: "Method not allowed." }, 405);
    }

    try {
      const token = request.headers
        .get("authorization")
        ?.match(/^Bearer\s+(\S+)$/i)?.[1];

      if (!token || !hasAuthenticatedRole(token)) {
        return respond({ error: "Sign in to continue with your order." }, 401);
      }

      const { data, error } = await admin.auth.getUser(token);

      if (error || !data.user) {
        return respond({ error: "Sign in to continue with your order." }, 401);
      }

      const payload = await request.json().catch(() => null);
      const operation = isObject(payload)
        ? getOperation(payload, data.user.id)
        : null;

      if (!operation) {
        return respond(
          { error: "Check your order details and try again." },
          400,
        );
      }

      const result = await admin.rpc(operation.name, operation.args);

      if (result.error?.code === "42501") {
        return respond({ error: "Consumer access is required." }, 403);
      }

      if (result.error?.code === "P0001") {
        return respond(
          { error: result.error.message.replace(/\bcart\b/gi, "basket") },
          409,
        );
      }

      if (result.error) throw result.error;

      if (
        (payload?.action === "add" || payload?.action === "update") &&
        isObject(result.data)
      ) {
        return respond({ basketItemId: result.data.cartItemId });
      }

      return respond(result.data);
    } catch (error) {
      console.error("Consumer ordering request failed", error);

      return respond(
        {
          error: "Your request could not be completed. Try again.",
        },
        503,
      );
    }
  };
