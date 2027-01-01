const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const typescript = require("typescript");

test("marketplace broadcasts refresh only changed details and affected badges", async () => {
  const subscriptions = new Map();
  const cancellations = [];
  const invalidations = [];
  const providerModule = { exports: {} };
  const source = typescript.transpileModule(
    fs.readFileSync(
      path.join(__dirname, "../src/providers/MarketplaceRealtimeProvider.tsx"),
      "utf8",
    ),
    { compilerOptions: { module: typescript.ModuleKind.CommonJS } },
  ).outputText;
  const mocks = {
    react: { useCallback: (callback) => callback },
    "@palenque/native-notifications": {
      useMarketplaceBroadcast(_client, role, account, callback) {
        assert.equal(account, "account");
        subscriptions.set(role, callback);
      },
    },
    "@tanstack/react-query": {
      useQueryClient: () => ({
        cancelQueries: (filters) => cancellations.push(filters),
        invalidateQueries: (filters) => invalidations.push(filters),
      }),
    },
    "@/src/config/supabaseClient": { supabase: {} },
    "@/src/features/app/consumer-tabs/orders/orderQueries": {
      consumerOrdersKey: (account) => ["consumer-orders", account],
    },
    "@/src/features/app/vendor-screens/orders/vendorOrderQueries": {
      vendorOrdersKey: (store) => ["vendor-orders", store],
    },
    "@/src/features/auth/phoneAuth": { hasCompleteProfile: () => true },
    "@/src/hooks/useAuth": {
      useAuth: () => ({
        session: { user: { id: "account" } },
        roles: ["consumer", "vendor"],
        vendorData: { id: "store", vendor_status: "approved" },
      }),
    },
  };

  vm.runInNewContext(source, {
    exports: providerModule.exports,
    module: providerModule,
    require: (name) => mocks[name],
  });

  providerModule.exports.MarketplaceRealtimeProvider({ children: null });

  const matchedKeys = async (role, change, keys) => {
    await subscriptions.get(role)(change);
    const filters = invalidations.pop();
    assert.equal(cancellations.pop(), filters);

    return keys.filter(
      (queryKey) =>
        filters.queryKey.every((segment, index) => segment === queryKey[index]) &&
        (filters.predicate?.({ queryKey }) ?? true),
    );
  };
  const consumerList = ["consumer-orders", "account", "All"];
  const consumerDetail = ["consumer-orders", "account", "detail", "15"];
  const otherConsumerDetail = ["consumer-orders", "account", "detail", "20"];
  const vendorList = ["vendor-orders", "store", "status", "All"];
  const vendorDetail = ["vendor-orders", "store", "detail", "32"];
  const otherVendorDetail = ["vendor-orders", "store", "detail", "33"];
  const vendorBadge = ["vendor-orders", "store", "pending-count", "account"];
  const anotherStore = ["vendor-orders", "other-store", "status", "All"];
  const consumerKeys = [consumerList, consumerDetail, otherConsumerDetail];
  const vendorKeys = [vendorList, vendorDetail, otherVendorDetail, vendorBadge, anotherStore];

  assert.deepEqual(
    await matchedKeys("consumer", { detailIds: [15] }, consumerKeys),
    [consumerList, consumerDetail],
  );
  assert.deepEqual(
    await matchedKeys("vendor", { detailIds: [32] }, vendorKeys),
    [vendorList, vendorDetail],
  );
  assert.deepEqual(
    await matchedKeys("vendor", { pendingCountChanged: true }, vendorKeys),
    [vendorList, vendorBadge],
  );
  assert.deepEqual(
    await matchedKeys("vendor", { allDetails: true }, vendorKeys),
    [vendorList, vendorDetail, otherVendorDetail],
  );
  assert.deepEqual(await matchedKeys("vendor", undefined, vendorKeys), [
    vendorList,
    vendorDetail,
    otherVendorDetail,
    vendorBadge,
  ]);
});
