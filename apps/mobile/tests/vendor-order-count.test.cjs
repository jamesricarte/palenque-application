const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const reactQuery = require("@tanstack/react-query");
const typescript = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
reactQuery.notifyManager.setScheduler(queueMicrotask);

test("vendor badge refreshes on order invalidation and ignores stale account responses", async () => {
  let auth = { session: { user: { id: "owner" } }, vendorData: { id: "3" } };
  const pending = Promise.withResolvers();
  const requests = [];
  const orders = [
    { vendorId: 3, status: "pending" },
    { vendorId: 3, status: "pending" },
    { vendorId: 3, status: "confirmed" },
    { vendorId: 3, status: "preparing" },
    { vendorId: 3, status: "ready" },
    { vendorId: 3, status: "completed" },
    { vendorId: 3, status: "cancelled" },
    { vendorId: 4, status: "pending" },
  ];
  const hookModule = { exports: {} };
  const source = typescript.transpileModule(
    fs.readFileSync(
      path.join(__dirname, "../src/hooks/useVendorOrderCount.ts"),
      "utf8",
    ),
    { compilerOptions: { module: typescript.ModuleKind.CommonJS } },
  ).outputText;
  const mocks = {
    react: React,
    "@tanstack/react-query": reactQuery,
    "@/src/features/app/vendor-screens/orders/vendorOrderQueries": {
      vendorOrdersKey: (vendorId) => ["vendor-orders", vendorId],
    },
    "@/src/hooks/useAuth": { useAuth: () => auth },
    "@/src/hooks/useScreenFocus": { useScreenFocus: () => true },
    "@/src/config/supabaseClient": {
      supabase: {
        from(table) {
          assert.equal(table, "vendor_orders");
          return {
            select(column, options) {
              assert.equal(column, "id");
              assert.equal(options.count, "exact");
              assert.equal(options.head, true);
              return {
                eq(column, vendorId) {
                  assert.equal(column, "vendor_id");
                  requests.push(vendorId);
                  return {
                    eq(statusColumn, status) {
                      assert.equal(statusColumn, "status");
                      assert.equal(status, "pending");
                      return {
                        abortSignal() {
                          if (requests.length === 2) return pending.promise;
                          return Promise.resolve({
                            count: orders.filter(
                              (order) =>
                                order.vendorId === vendorId &&
                                order.status === status,
                            ).length,
                          });
                        },
                      };
                    },
                  };
                },
              };
            },
          };
        },
      },
    },
  };

  vm.runInNewContext(source, {
    exports: hookModule.exports,
    module: hookModule,
    require: (name) => mocks[name],
    console,
  });

  let count;
  let root;
  let refresh;
  const queryClient = new reactQuery.QueryClient();
  const renderProbe = () =>
    React.createElement(
      reactQuery.QueryClientProvider,
      { client: queryClient },
      React.createElement(Probe),
    );

  function Probe() {
    count = hookModule.exports.useVendorOrderCount();
    return null;
  }

  await renderer.act(async () => {
    root = renderer.create(renderProbe());
  });
  assert.equal(count.orderCount, 2);

  await renderer.act(async () => {
    refresh = count.fetchOrderCount();
  });
  auth = { session: { user: { id: "other" } }, vendorData: { id: "4" } };
  await renderer.act(async () => root.update(renderProbe()));
  assert.equal(count.orderCount, 1);

  await renderer.act(async () => {
    pending.resolve({ count: 99 });
    await refresh;
  });
  assert.equal(count.orderCount, 1);

  orders.push({ vendorId: 4, status: "pending" });
  await renderer.act(async () => {
    await queryClient.invalidateQueries({ queryKey: ["vendor-orders", "4"] });
  });
  assert.equal(count.orderCount, 2);

  auth = { session: null, vendorData: null };
  await renderer.act(async () => root.update(renderProbe()));
  assert.equal(count.orderCount, 0);
  assert.deepEqual(requests, [3, 3, 4, 4]);
  await renderer.act(async () => root.unmount());
  queryClient.clear();
});
