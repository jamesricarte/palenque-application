import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import vm from "node:vm";
import typescript from "typescript";

function createHarness() {
  let resolveAuth;
  let rejectAuth;
  let onPayload;
  let onStatus;
  let removed = 0;
  let channelCount = 0;
  const connections = [];
  const changes = [];
  const filters = [];
  const authTokens = [];
  const authorization = new Promise((resolve, reject) => {
    resolveAuth = resolve;
    rejectAuth = reject;
  });
  const channel = {
    on(event, filter, callback) {
      filters.push({ event, filter });
      onPayload = callback;
      return channel;
    },
    subscribe(callback) {
      onStatus = callback;
      return channel;
    },
  };
  const client = {
    realtime: {
      setAuth(token) {
        authTokens.push(token);
        return authorization;
      },
    },
    channel() {
      channelCount += 1;
      return channel;
    },
    removeChannel(value) {
      assert.equal(value, channel);
      removed += 1;
      return Promise.resolve("ok");
    },
  };
  const filename = fileURLToPath(new URL("../src/services/applicationRealtimeService.ts", import.meta.url));
  const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: typescript.ModuleKind.CommonJS },
  }).outputText;
  const loaded = { exports: {} };

  vm.runInNewContext(source, {
    module: loaded,
    exports: loaded.exports,
    crypto: { randomUUID: () => "unique-channel-id" },
    require(moduleName) {
      assert.equal(moduleName, "@/config/supabase");
      return { supabase: client };
    },
  });

  const stop = loaded.exports.subscribeToApplicationChanges(
    "verified-access-token",
    {
      onConnection: (value) => connections.push(value),
      onChange: (value) => changes.push(JSON.parse(JSON.stringify(value))),
    },
  );

  return {
    stop,
    connections,
    changes,
    filters,
    authTokens,
    get channelCount() {
      return channelCount;
    },
    get removed() {
      return removed;
    },
    async authorize() {
      resolveAuth();
      await authorization;
      await Promise.resolve();
    },
    async rejectAuthorization() {
      rejectAuth(new Error("Authorization failed"));
      await authorization.catch(() => undefined);
      await Promise.resolve();
    },
    payload: (payload) => onPayload(payload),
    status: (status) => onStatus(status),
  };
}

test("waits for verified Realtime auth and subscribes to the application table", async () => {
  const harness = createHarness();
  assert.equal(harness.channelCount, 0);
  assert.deepEqual(harness.authTokens, ["verified-access-token"]);
  await harness.authorize();
  assert.equal(harness.channelCount, 1);
  assert.equal(
    JSON.stringify(harness.filters),
    JSON.stringify([
      {
        event: "postgres_changes",
        filter: { event: "*", schema: "public", table: "vendor_applications" },
      },
    ]),
  );
  harness.status("SUBSCRIBED");
  harness.payload({ eventType: "INSERT", new: { id: 42 }, old: {} });
  harness.payload({ eventType: "UPDATE", new: { id: 42 }, old: {} });
  harness.payload({ eventType: "DELETE", new: {}, old: { id: 42 } });
  assert.deepEqual(harness.changes, [
    { type: "INSERT", id: 42 },
    { type: "UPDATE", id: 42 },
    { type: "DELETE", id: 42 },
  ]);
  assert.deepEqual(harness.connections, ["connecting", "live"]);
  harness.stop();
  assert.equal(harness.removed, 1);
});

test("cleanup before authentication prevents a stale subscription", async () => {
  const harness = createHarness();
  harness.stop();
  await harness.authorize();
  assert.equal(harness.channelCount, 0);
  assert.equal(harness.removed, 0);
});

test("channel failures expose disconnects and removed channels ignore late events", async () => {
  const harness = createHarness();
  await harness.authorize();
  harness.status("CHANNEL_ERROR");
  harness.status("SUBSCRIBED");
  assert.deepEqual(harness.connections, ["connecting", "disconnected", "live"]);
  harness.stop();
  harness.payload({ eventType: "INSERT", new: { id: 42 }, old: {} });
  harness.status("CLOSED");
  assert.deepEqual(harness.changes, []);
  assert.equal(harness.connections.at(-1), "live");
});

test("failed authentication does not create a channel", async () => {
  const harness = createHarness();
  await harness.rejectAuthorization();
  assert.deepEqual(harness.connections, ["connecting", "disconnected"]);
  assert.equal(harness.channelCount, 0);
  harness.stop();
});
