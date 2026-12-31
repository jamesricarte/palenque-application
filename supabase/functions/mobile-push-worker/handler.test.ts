import assert from "node:assert/strict";
import {
  createMobilePushHandler,
  type Delivery,
  type DeliveryResult,
} from "./handler.ts";

const hourMs = 60 * 60_000;
const workerSecret = "unit-test-worker-secret";
const expoAccessToken = "unit-test-expo-token";

function workerRequest(secret = workerSecret): Request {
  return new Request("http://localhost/mobile-push-worker", {
    method: "POST",
    headers: { "x-push-worker-secret": secret },
  });
}

function job(overrides: Partial<Delivery> = {}): Delivery {
  return {
    delivery_id: 12,
    lease_token: "test-lease",
    mode: "send",
    attempts: 1,
    notification_id: 7,
    notification_type: "rider_delivery_offer",
    title: "New delivery request",
    body: "Open Palenque Rider for details.",
    expo_push_token: "ExpoPushToken[example]",
    expires_at: new Date(Date.now() + hourMs).toISOString(),
    expo_ticket_id: null,
    expo_ticket_at: null,
    application: "rider",
    ...overrides,
  };
}

function setup(
  delivery: Delivery,
  fetcher: typeof fetch,
  isActive = true,
) {
  const results: DeliveryResult[] = [];
  const calls = { claim: 0, verify: 0, fetch: 0 };
  const handler = createMobilePushHandler({
    claim: (limit) => {
      calls.claim += 1;
      assert.equal(limit, 12);
      return Promise.resolve([delivery]);
    },
    verify: (claimed) => {
      calls.verify += 1;
      assert.equal(claimed.lease_token, "test-lease");
      return Promise.resolve(isActive);
    },
    finish: (claimed, result) => {
      assert.equal(claimed.lease_token, "test-lease");
      results.push(result);
      return Promise.resolve(true);
    },
    fetcher: (...args) => {
      calls.fetch += 1;
      return fetcher(...args);
    },
    workerSecret,
    expoAccessToken,
  });
  return { handler, calls, results };
}

Deno.test("rejects an unauthenticated invocation before claiming jobs", async () => {
  const run = setup(job(), () => Promise.resolve(Response.json({})));

  assert.equal((await run.handler(workerRequest("incorrect"))).status, 401);
  assert.deepEqual(run.calls, { claim: 0, verify: 0, fetch: 0 });
});

Deno.test("sends a visible Android alert and schedules its Expo receipt", async () => {
  const startedAt = Date.now();
  const delivery = job();
  const run = setup(delivery, async (input, init) => {
    const request = new Request(String(input), init);
    assert.equal(request.url, "https://exp.host/--/api/v2/push/send");
    assert.equal(
      request.headers.get("Authorization"),
      `Bearer ${expoAccessToken}`,
    );

    const payload = await request.json();
    assert.equal(payload.to, "ExpoPushToken[example]");
    assert.equal(payload.channelId, "marketplace");
    assert.equal(payload.priority, "high");
    assert.equal(payload.tag, "palenque-7");
    assert.equal(
      payload.expiration,
      Math.floor(Date.parse(delivery.expires_at) / 1_000),
    );
    assert.deepEqual(payload.data, {
      notificationId: "7",
      notificationType: "rider_delivery_offer",
    });

    return Response.json({ data: [{ status: "ok", id: "expo-ticket" }] });
  });

  assert.equal((await run.handler(workerRequest())).status, 200);
  assert.deepEqual(run.calls, { claim: 1, verify: 1, fetch: 1 });
  assert.equal(run.results[0].result_status, "receipt_pending");
  assert.equal(run.results[0].ticket_id, "expo-ticket");
  assert.ok(Date.parse(run.results[0].next_attempt_at!) >= startedAt + 900_000);
});

Deno.test("skips sending a job when the device or delivery was revoked", async () => {
  const run = setup(job(), () => Promise.resolve(Response.json({})), false);

  await run.handler(workerRequest());
  assert.deepEqual(run.calls, { claim: 1, verify: 1, fetch: 0 });
  assert.deepEqual(run.results, [{ result_status: "cancelled" }]);
});

Deno.test("honors Retry-After and stops retrying when attempts or TTL run out", async () => {
  const startedAt = Date.now();
  const rateLimited = () =>
    Promise.resolve(
      Response.json({}, { status: 429, headers: { "Retry-After": "120" } }),
    );

  const retry = setup(job(), rateLimited);
  const exhausted = setup(job({ attempts: 6 }), rateLimited);
  const expiring = setup(
    job({ expires_at: new Date(startedAt + 60_000).toISOString() }),
    rateLimited,
  );

  await Promise.all(
    [retry, exhausted, expiring].map((run) => run.handler(workerRequest())),
  );

  assert.equal(retry.results[0].result_status, "pending");
  assert.ok(
    Date.parse(retry.results[0].next_attempt_at!) >= startedAt + 120_000,
  );
  assert.equal(exhausted.results[0].result_status, "failed");
  assert.equal(expiring.results[0].result_status, "expired");
});

Deno.test("checks previously sent receipts after the notification's send TTL", async () => {
  const delivery = job({
    mode: "receipt",
    expo_ticket_id: "expo-ticket",
    expo_ticket_at: new Date(Date.now() - hourMs).toISOString(),
    expires_at: new Date(Date.now() - 60_000).toISOString(),
  });
  const run = setup(delivery, async (input, init) => {
    const request = new Request(String(input), init);
    assert.equal(request.url, "https://exp.host/--/api/v2/push/getReceipts");
    assert.deepEqual(await request.json(), { ids: ["expo-ticket"] });
    return Response.json({ data: { "expo-ticket": { status: "ok" } } });
  });

  await run.handler(workerRequest());
  assert.deepEqual(run.results, [{ result_status: "accepted" }]);
  assert.equal(run.calls.verify, 0);
});

Deno.test("keeps waiting for a missing receipt without resending", async () => {
  const delivery = job({
    mode: "receipt",
    expo_ticket_id: "expo-ticket",
    expo_ticket_at: new Date(Date.now() - hourMs).toISOString(),
  });
  const run = setup(
    delivery,
    () => Promise.resolve(Response.json({ data: {} })),
  );

  await run.handler(workerRequest());
  assert.equal(run.results[0].result_status, "receipt_pending");
  assert.equal(run.results[0].error_code, "EXPO_RECEIPT_PENDING");
  assert.equal(run.results[0].ticket_id, undefined);
});

Deno.test("requests guarded invalidation when FCM rejects a registered device", async () => {
  const delivery = job({
    mode: "receipt",
    expo_ticket_id: "expo-ticket",
    expo_ticket_at: new Date(Date.now() - hourMs).toISOString(),
  });
  const run = setup(delivery, () =>
    Promise.resolve(
      Response.json({
        data: {
          "expo-ticket": {
            status: "error",
            details: { error: "DeviceNotRegistered" },
          },
        },
      }),
    ));

  await run.handler(workerRequest());
  assert.deepEqual(run.results, [{
    result_status: "invalid_device",
    error_code: "DeviceNotRegistered",
  }]);
});
