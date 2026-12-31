import { createHash, timingSafeEqual } from "node:crypto";
import {
  type ExpoFailure,
  expoFailure,
  getReceipt,
  getTicket,
  isExpoConfigurationError,
  requestExpo,
} from "./expo.ts";

const batchSize = 12;
const concurrency = 4;
const maxAttempts = 6;
const initialReceiptDelayMs = 15 * 60_000;
const repeatReceiptDelayMs = 10 * 60_000;
const receiptWindowMs = 24 * 60 * 60_000;
const androidChannel = "marketplace";

export interface Delivery {
  delivery_id: number;
  lease_token: string;
  mode: "send" | "receipt";
  attempts: number;
  notification_id: number;
  notification_type: string;
  title: string;
  body: string;
  expo_push_token: string;
  expires_at: string;
  expo_ticket_id: string | null;
  expo_ticket_at: string | null;
  application: string;
}

export interface DeliveryResult {
  result_status:
    | "pending"
    | "receipt_pending"
    | "accepted"
    | "failed"
    | "expired"
    | "unknown"
    | "cancelled"
    | "invalid_device";
  next_attempt_at?: string;
  ticket_id?: string;
  error_code?: string;
}

interface WorkerDependencies {
  claim: (batchSize: number) => Promise<Delivery[]>;
  verify: (delivery: Delivery) => Promise<boolean>;
  finish: (delivery: Delivery, result: DeliveryResult) => Promise<boolean>;
  fetcher: typeof fetch;
  workerSecret: string | undefined;
  expoAccessToken: string | undefined;
}

function checkSecret(provided: string, expected: string): boolean {
  return timingSafeEqual(
    createHash("sha256").update(provided).digest(),
    createHash("sha256").update(expected).digest(),
  );
}

function nextAttempt(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

function sendFailure(
  delivery: Delivery,
  failure: ExpoFailure,
  now: number,
): DeliveryResult {
  const expiry = Date.parse(delivery.expires_at);
  const error = { error_code: failure.code };

  if (failure.code === "DeviceNotRegistered") {
    return { result_status: "invalid_device", ...error };
  }

  if (!failure.retryable) return { result_status: "failed", ...error };

  if (now >= expiry) return { result_status: "expired", ...error };

  if (delivery.attempts >= maxAttempts) {
    return { result_status: "failed", ...error };
  }

  const backoffMs = 15_000 * 2 ** Math.max(delivery.attempts - 1, 0);
  const retryAt = now + Math.max(
    backoffMs + Math.random() * backoffMs * 0.25,
    failure.retryAfterMs,
  );

  if (retryAt >= expiry) return { result_status: "expired", ...error };

  return {
    result_status: "pending",
    next_attempt_at: nextAttempt(retryAt),
    ...error,
  };
}

function receiptFailure(
  failure: ExpoFailure,
  now: number,
  deadline: number,
): DeliveryResult {
  const error = { error_code: failure.code };
  const retryAt = now + Math.max(repeatReceiptDelayMs, failure.retryAfterMs);

  if (!failure.retryable || retryAt >= deadline) {
    return { result_status: "unknown", ...error };
  }

  return {
    result_status: "receipt_pending",
    next_attempt_at: nextAttempt(retryAt),
    ...error,
  };
}

async function sendDelivery(
  delivery: Delivery,
  fetcher: typeof fetch,
  accessToken: string,
): Promise<DeliveryResult> {
  const expiry = Date.parse(delivery.expires_at);
  const expirationSeconds = Math.floor(expiry / 1_000);

  if (expirationSeconds * 1_000 <= Date.now()) {
    return { result_status: "expired" };
  }

  const response = await requestExpo(fetcher, accessToken, "send", {
    to: delivery.expo_push_token,
    title: delivery.title,
    body: delivery.body,
    channelId: androidChannel,
    expiration: expirationSeconds,
    priority: delivery.notification_type === "rider_delivery_offer"
      ? "high"
      : "normal",
    tag: `palenque-${delivery.notification_id}`,
    data: {
      notificationId: String(delivery.notification_id),
      notificationType: delivery.notification_type,
    },
  });
  const now = Date.now();

  if (!response.ok) return sendFailure(delivery, response.failure, now);

  const ticket = getTicket(response.data);
  if (ticket?.status === "ok" && typeof ticket.id === "string" && ticket.id) {
    return {
      result_status: "receipt_pending",
      next_attempt_at: nextAttempt(now + initialReceiptDelayMs),
      ticket_id: ticket.id,
    };
  }

  const failure = ticket?.status === "error"
    ? expoFailure(ticket.details?.error, "EXPO_TICKET_ERROR")
    : expoFailure(null, "EXPO_INVALID_TICKET", true);
  return sendFailure(delivery, failure, now);
}

async function checkReceipt(
  delivery: Delivery,
  fetcher: typeof fetch,
  accessToken: string,
): Promise<DeliveryResult> {
  const ticketId = delivery.expo_ticket_id;
  const deadline = Date.parse(delivery.expo_ticket_at ?? "") + receiptWindowMs;

  if (!ticketId || !Number.isFinite(deadline) || Date.now() >= deadline) {
    return { result_status: "unknown", error_code: "EXPO_RECEIPT_EXPIRED" };
  }

  const response = await requestExpo(
    fetcher,
    accessToken,
    "getReceipts",
    { ids: [ticketId] },
  );
  const now = Date.now();

  if (!response.ok) return receiptFailure(response.failure, now, deadline);

  const receipt = getReceipt(response.data, ticketId);
  if (receipt?.status === "ok") return { result_status: "accepted" };

  if (receipt?.status === "error") {
    const failure = expoFailure(receipt.details?.error, "EXPO_RECEIPT_ERROR");
    return sendFailure(delivery, failure, now);
  }

  return receiptFailure(
    expoFailure(null, "EXPO_RECEIPT_PENDING", true),
    now,
    deadline,
  );
}

async function processDelivery(
  delivery: Delivery,
  deps: WorkerDependencies,
  accessToken: string,
): Promise<boolean> {
  try {
    if (delivery.mode === "send") {
      if (Date.parse(delivery.expires_at) <= Date.now()) {
        return await deps.finish(delivery, { result_status: "expired" });
      }

      if (!await deps.verify(delivery)) {
        return await deps.finish(delivery, { result_status: "cancelled" });
      }
    }

    const result = delivery.mode === "receipt"
      ? await checkReceipt(delivery, deps.fetcher, accessToken)
      : await sendDelivery(delivery, deps.fetcher, accessToken);

    if (result.error_code && isExpoConfigurationError(result.error_code)) {
      console.error("Mobile push configuration requires attention", {
        application: delivery.application,
        code: result.error_code,
      });
    }

    return await deps.finish(delivery, result);
  } catch {
    console.error("Could not process mobile push delivery", {
      deliveryId: delivery.delivery_id,
    });
    return false;
  }
}

export function createMobilePushHandler(deps: WorkerDependencies) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { Allow: "POST" } });
    }

    if (!deps.workerSecret) {
      console.error("PUSH_WORKER_SECRET is missing");
      return Response.json({ error: "Worker unavailable" }, { status: 503 });
    }

    const providedSecret = request.headers.get("x-push-worker-secret");
    if (!providedSecret || !checkSecret(providedSecret, deps.workerSecret)) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const accessToken = deps.expoAccessToken;
    if (!accessToken) {
      console.error("EXPO_ACCESS_TOKEN is missing");
      return Response.json({ error: "Worker unavailable" }, { status: 503 });
    }

    let deliveries: Delivery[];
    try {
      deliveries = await deps.claim(batchSize);
    } catch {
      console.error("Could not claim mobile push deliveries");
      return Response.json({ error: "Claim failed" }, { status: 500 });
    }

    let processed = 0;
    for (let offset = 0; offset < deliveries.length; offset += concurrency) {
      const results = await Promise.all(
        deliveries.slice(offset, offset + concurrency).map((delivery) =>
          processDelivery(delivery, deps, accessToken)
        ),
      );
      processed += results.filter(Boolean).length;
    }

    return Response.json({ claimed: deliveries.length, processed });
  };
}
