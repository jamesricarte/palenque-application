const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const typescript = require("typescript");

const source = path.resolve(
  __dirname,
  "../src/features/notifications/useDeliveryOffer.ts",
);
const { outputText } = typescript.transpileModule(readFileSync(source, "utf8"), {
  compilerOptions: { module: typescript.ModuleKind.CommonJS },
});

test("a mounted rider modal treats lower and reused notification IDs as new offers", async () => {
  const slots = [];
  const seen = [];
  const opened = [];
  const exports = {};
  let index = 0;
  let queryKey;

  const mocks = {
    react: {
      useRef(initial) {
        const slot = index++;
        slots[slot] ??= { current: initial };
        return slots[slot];
      },
      useState(initial) {
        const slot = index++;
        slots[slot] ??= { value: initial };
        const state = slots[slot];
        return [state.value, (value) => (state.value = value)];
      },
      useEffect() {},
      useCallback: (callback) => callback,
    },
    "react-native": { AppState: { currentState: "active" } },
    "@tanstack/react-query": {
      useQuery(options) {
        queryKey = JSON.stringify(options.queryKey);
        return {
          data: options.enabled ? { id: "42", status: "offered" } : null,
          dataUpdatedAt: Date.now(),
        };
      },
    },
    "@palenque/native-notifications": {
      getRiderOfferKey: (offer) => `${offer.id}:${offer.created_at}`,
    },
    "@/src/features/deliveries/deliveryDetailQuery": {},
    "@/src/features/deliveries/deliveryListQuery": {
      deliveryListKey: (accountId) => ["rider-deliveries", accountId],
    },
    "@/src/providers/DeliveryProvider": {
      useDeliveryStateContext: () => ({ accountId: "rider-account" }),
    },
  };

  vm.runInNewContext(outputText, { exports, require: (name) => mocks[name] });

  const render = (id, createdAt) => {
    index = 0;

    return exports.useDeliveryOffer({
      ready: true,
      notification: { id, created_at: createdAt, entity_id: 42 },
      markOfferSeen: async (offer) => seen.push([offer.id, offer.created_at]),
      open: async (notificationId) => {
        opened.push(notificationId);
        return true;
      },
    });
  };

  const previous = render(161, "2027-01-01T10:00:00Z");
  previous.minimize();
  previous.minimize();
  assert.equal(render(161, "2027-01-01T10:00:00Z"), null);

  const afterReset = render(7, "2027-01-01T10:01:00Z");
  const resetQueryKey = queryKey;
  assert.notEqual(afterReset.key, previous.key);
  previous.minimize();
  afterReset.minimize();

  const reused = render(7, "2027-01-01T10:02:00Z");
  assert.notEqual(reused.key, afterReset.key);
  assert.notEqual(queryKey, resetQueryKey);
  await reused.openDetails();
  assert.deepEqual(opened, [7]);
  assert.deepEqual(seen, [
    [161, "2027-01-01T10:00:00Z"],
    [7, "2027-01-01T10:01:00Z"],
    [7, "2027-01-01T10:02:00Z"],
  ]);
});
