const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const { QueryClient, QueryClientProvider, notifyManager } = require("@tanstack/react-query");
const typescript = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
notifyManager.setScheduler(queueMicrotask);

test("vendor orders load the selected filter and switch after successful status updates", async () => {
  const auth = { isLoading: false, vendorData: { id: "3" } };
  const requests = [];
  const actions = [];
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const mocks = {
    react: React,
    "expo-router": {},
    "@tanstack/react-query": require("@tanstack/react-query"),
    "@palenque/shared-utils": {},
    "@/src/hooks/useScreenFocus": { useScreenFocus: () => true },
    "@/src/features/app/consumer-tabs/orders/orderQueries": {
      consumerOrdersKey: () => ["consumer-orders"],
    },
    "@/src/hooks/useAuth": { useAuth: () => auth },
    "@/src/hooks/usePullToRefresh": {
      usePullToRefresh: (load) => ({ handleRefresh: load }),
    },
    "@/src/config/supabaseClient": {
      supabase: {
        from() {
          let filter;
          let cursor;
          const query = {
            select: () => query,
            order: () => query,
            eq(column, value) {
              if (column === "status") filter = value;
              return query;
            },
            limit: () => query,
            lt(column, value) {
              if (column === "id") cursor = value;
              return query;
            },
            abortSignal(signal) {
              const request = Promise.withResolvers();
              requests.push({ ...request, filter, cursor, signal });
              return request.promise;
            },
          };

          return query;
        },
      },
    },
    "@/src/features/app/ordering/pricing": { formatMoney: String },
    "@/src/features/app/orders/orderPresentation": { formatOrderPayment: String },
    "@/src/features/app/vendor-screens/orders/vendorDeliveryApi": {
      requestVendorDelivery(payload) {
        const request = Promise.withResolvers();
        actions.push({ ...request, payload });
        return request.promise;
      },
    },
    "@/src/features/app/checkout/pickupWindows": {},
  };
  const load = (filename) => {
    const loaded = { exports: {} };
    const fullPath = path.join(__dirname, "../src/features/app/vendor-screens/orders", filename);
    const source = typescript.transpileModule(fs.readFileSync(fullPath, "utf8"), {
      compilerOptions: { module: typescript.ModuleKind.CommonJS },
    }).outputText;

    vm.runInNewContext(source, {
      module: loaded,
      exports: loaded.exports,
      require: (name) => mocks[name],
      console,
    });

    return loaded.exports;
  };
  mocks["@/src/features/app/vendor-screens/orders/vendorOrderQueries"] =
    load("vendorOrderQueries.ts");
  const hookModule = load("useVendorOrders.ts");

  const resolveOrders = (request, data) => renderer.act(async () => {
    request.resolve({ data, error: null });
  });
  let list;
  let root;
  let accessLoading = true;

  function Probe() {
    list = hookModule.useVendorOrders(undefined, accessLoading);
    return null;
  }

  const renderProbe = () =>
    React.createElement(QueryClientProvider, { client: queryClient }, React.createElement(Probe));

  await renderer.act(async () => {
    root = renderer.create(renderProbe());
  });
  assert.equal(list.loading, true);
  assert.equal(requests.length, 0);

  accessLoading = false;
  await renderer.act(async () => root.update(renderProbe()));
  assert.equal(list.loading, true);
  await resolveOrders(requests[0], [{ id: 1, status: "pending" }]);
  assert.equal(list.loading, false);

  await renderer.act(async () => list.setActiveTab("Ready"));
  assert.equal(list.loading, true);
  assert.equal(requests[1].filter, "ready");

  await renderer.act(async () => list.setActiveTab("Completed"));
  assert.equal(requests[1].signal.aborted, true);
  await resolveOrders(requests[1], []);
  assert.equal(list.loading, true);
  assert.equal(requests[2].filter, "completed");

  await resolveOrders(requests[2], [{ id: 2, status: "completed" }]);
  assert.equal(list.loading, false);
  assert.equal(list.orders[0].id, "2");

  await renderer.act(async () => list.setActiveTab("All"));
  assert.equal(list.loading, false);
  assert.equal(list.orders[0].id, "1");
  await resolveOrders(requests[3], [{ id: 1, status: "pending" }]);

  await renderer.act(async () => list.setActiveTab("Completed"));
  assert.equal(list.loading, false);
  assert.equal(list.orders[0].id, "2");
  assert.equal(requests[4].filter, "completed");
  await resolveOrders(requests[4], [{ id: 2, status: "completed" }]);

  await renderer.act(async () => { void list.handleRefresh(); });
  assert.equal(list.loading, false);
  assert.equal(list.orders[0].id, "2");
  await resolveOrders(requests[5], []);
  assert.equal(list.loading, false);
  assert.equal(list.orders.length, 0);

  await renderer.act(async () => list.setActiveTab("Ready"));
  await resolveOrders(requests.at(-1), [{ id: 3, status: "ready" }]);

  await renderer.act(async () => list.openConfirmation("3", "paid"));
  await renderer.act(async () => { void list.confirmOrderAction(); });
  assert.equal(actions.at(-1).payload.action, "paid");
  await renderer.act(async () => actions.at(-1).resolve());
  assert.equal(list.activeTab, "Ready");
  await resolveOrders(requests.at(-1), [{ id: 3, status: "ready" }]);

  await renderer.act(async () => list.openConfirmation("3", "completed"));
  await renderer.act(async () => { void list.confirmOrderAction(); });
  assert.equal(list.activeTab, "Ready");
  await renderer.act(async () => actions.at(-1).reject("Update failed"));
  assert.equal(list.activeTab, "Ready");
  assert.equal(list.confirmation.action, "completed");

  await renderer.act(async () => { void list.confirmOrderAction(); });
  assert.equal(actions.at(-1).payload.status, "completed");
  await renderer.act(async () => actions.at(-1).resolve());
  assert.equal(list.activeTab, "Completed");
  assert.equal(list.confirmation, null);
  assert.equal(requests.at(-1).filter, "completed");
  await resolveOrders(requests.at(-1), [{ id: 3, status: "completed" }]);
  assert.equal(list.orders[0].id, "3");

  await renderer.act(async () => root.unmount());
  queryClient.clear();
});
