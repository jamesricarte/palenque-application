const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const typescript = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test("vendor orders wait for the selected filter and retain results during refresh", async () => {
  const auth = { isLoading: false, vendorData: { id: "3" } };
  const requests = [];
  const mocks = {
    react: React,
    "expo-router": {
      useFocusEffect: (effect) => React.useEffect(effect, [effect]),
    },
    "@/src/hooks/useAuth": { useAuth: () => auth },
    "@/src/hooks/usePullToRefresh": {
      usePullToRefresh: (load) => ({ handleRefresh: load }),
    },
    "@/src/config/supabaseClient": {
      supabase: {
        from() {
          let filter;
          const query = {
            select: () => query,
            order: () => query,
            eq(column, value) {
              if (column === "status") filter = value;
              return query;
            },
            range() {
              const request = Promise.withResolvers();
              requests.push({ ...request, filter });
              return request.promise;
            },
          };

          return query;
        },
      },
    },
    "@/src/features/app/ordering/pricing": { formatMoney: String },
    "@/src/features/app/orders/orderPresentation": { formatOrderPayment: String },
    "@/src/features/app/vendor-screens/orders/vendorDeliveryApi": {},
    "@/src/features/app/checkout/pickupWindows": {},
  };
  const hookModule = { exports: {} };
  const filename = path.join(__dirname, "../src/features/app/vendor-screens/orders/useVendorOrders.ts");
  const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: typescript.ModuleKind.CommonJS },
  }).outputText;

  vm.runInNewContext(source, {
    module: hookModule,
    exports: hookModule.exports,
    require: (name) => mocks[name],
    console,
  });

  const resolveOrders = (request, data) => renderer.act(async () => {
    request.resolve({ data, error: null });
  });
  let list;
  let root;
  let accessLoading = true;

  function Probe() {
    list = hookModule.exports.useVendorOrders(undefined, accessLoading);
    return null;
  }

  await renderer.act(async () => {
    root = renderer.create(React.createElement(Probe));
  });
  assert.equal(list.loading, true);
  assert.equal(requests.length, 0);

  accessLoading = false;
  await renderer.act(async () => root.update(React.createElement(Probe)));
  assert.equal(list.loading, true);
  await resolveOrders(requests[0], [{ id: 1, status: "pending" }]);
  assert.equal(list.loading, false);

  await renderer.act(async () => list.setActiveTab("Ready"));
  assert.equal(list.loading, true);
  assert.equal(requests[1].filter, "ready");

  await renderer.act(async () => list.setActiveTab("Completed"));
  await resolveOrders(requests[1], []);
  assert.equal(list.loading, true);
  assert.equal(requests[2].filter, "completed");

  await resolveOrders(requests[2], [{ id: 2, status: "completed" }]);
  assert.equal(list.loading, false);
  assert.equal(list.orders[0].id, "2");

  await renderer.act(async () => { void list.handleRefresh(); });
  assert.equal(list.loading, false);
  assert.equal(list.orders[0].id, "2");
  await resolveOrders(requests[3], []);
  assert.equal(list.loading, false);
  assert.equal(list.orders.length, 0);
  await renderer.act(async () => root.unmount());
});
