const expoPushUrl = "https://exp.host/--/api/v2/push";
const requestTimeoutMs = 8_000;
const knownErrors = new Set([
  "DeviceNotRegistered",
  "MessageRateExceeded",
  "MessageTooBig",
  "MismatchSenderId",
  "InvalidCredentials",
  "UNAUTHORIZED",
  "TOO_MANY_REQUESTS",
  "PUSH_TOO_MANY_EXPERIENCE_IDS",
  "PUSH_TOO_MANY_NOTIFICATIONS",
  "PUSH_TOO_MANY_RECEIPTS",
]);

const configurationErrors = new Set([
  "InvalidCredentials",
  "MismatchSenderId",
  "UNAUTHORIZED",
  "HTTP_401",
  "HTTP_403",
]);

interface ExpoStatus {
  status?: "ok" | "error";
  id?: string;
  details?: { error?: unknown };
}

interface ExpoEnvelope {
  data?: ExpoStatus | ExpoStatus[] | Record<string, ExpoStatus>;
  errors?: { code?: unknown }[];
}

export interface ExpoFailure {
  code: string;
  retryable: boolean;
  retryAfterMs: number;
}

type ExpoResult =
  | { ok: true; data: ExpoEnvelope["data"] }
  | { ok: false; failure: ExpoFailure };

export function isExpoConfigurationError(code: string): boolean {
  return configurationErrors.has(code);
}

export function expoFailure(
  reportedCode: unknown,
  fallback: string,
  retryable = false,
  retryAfterMs = 0,
): ExpoFailure {
  const code = typeof reportedCode === "string" &&
      knownErrors.has(reportedCode)
    ? reportedCode
    : fallback;

  return {
    code,
    retryable: retryable || code === "TOO_MANY_REQUESTS" ||
      code === "MessageRateExceeded",
    retryAfterMs,
  };
}

export function retryAfterMilliseconds(value: string | null): number {
  if (!value) return 0;

  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1_000);

  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : 0;
}

export async function requestExpo(
  fetcher: typeof fetch,
  accessToken: string,
  operation: "send" | "getReceipts",
  body: unknown,
): Promise<ExpoResult> {
  let response: Response;

  try {
    response = await fetcher(`${expoPushUrl}/${operation}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(requestTimeoutMs),
    });
  } catch {
    return { ok: false, failure: expoFailure(null, "EXPO_NETWORK", true) };
  }

  const envelope = await response.json().catch(() => null) as
    | ExpoEnvelope
    | null;

  if (!response.ok || envelope?.errors?.length) {
    return {
      ok: false,
      failure: expoFailure(
        envelope?.errors?.[0]?.code,
        `HTTP_${response.status}`,
        response.status === 408 || response.status === 429 ||
          response.status >= 500,
        retryAfterMilliseconds(response.headers.get("Retry-After")),
      ),
    };
  }

  if (!envelope || typeof envelope !== "object") {
    return {
      ok: false,
      failure: expoFailure(null, "EXPO_INVALID_RESPONSE", true),
    };
  }

  return { ok: true, data: envelope.data };
}

export function getTicket(data: ExpoEnvelope["data"]): ExpoStatus | undefined {
  if (!data) return undefined;
  if (Array.isArray(data)) return data[0];
  return "status" in data ? data as ExpoStatus : undefined;
}

export function getReceipt(
  data: ExpoEnvelope["data"],
  ticketId: string,
): ExpoStatus | undefined {
  if (!data || Array.isArray(data) || typeof data !== "object") {
    return undefined;
  }

  return (data as Record<string, ExpoStatus>)[ticketId];
}
