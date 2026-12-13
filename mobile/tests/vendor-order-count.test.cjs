const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const typescript = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test("vendor badge counts owned New orders and ignores stale account responses", async () => {
  let auth = { session: { user: { id: "owner" } }, vendorData: { id: "3" } };
  const pending = Promise.withResolvers();
  const requests = [];
  const orders = [
    { vendorId: "3", status: "pending" },
    { vendorId: "3", status: "pending" },
    { vendorId: "3", status: "confirmed" },
    { vendorId: "3", status: "preparing" },
    { vendorId: "3", status: "ready" },
    { vendorId: "3", status: "completed" },
    { vendorId: "3", status: "cancelled" },
    { vendorId: "4", status: "pending" },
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
    "expo-router": {
      useFocusEffect: (callback) => React.useEffect(callback, [callback]),
    },
    "@/src/hooks/useAuth": { useAuth: () => auth },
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

  function Probe() {
    count = hookModule.exports.useVendorOrderCount();
    return null;
  }

  await renderer.act(async () => {
    root = renderer.create(React.createElement(Probe));
  });
  assert.equal(count.orderCount, 2);

  await renderer.act(async () => {
    refresh = count.fetchOrderCount();
  });
  auth = { session: { user: { id: "other" } }, vendorData: { id: "4" } };
  await renderer.act(async () => root.update(React.createElement(Probe)));
  assert.equal(count.orderCount, 1);

  await renderer.act(async () => {
    pending.resolve({ count: 99 });
    await refresh;
  });
  assert.equal(count.orderCount, 1);

  auth = { session: null, vendorData: null };
  await renderer.act(async () => root.update(React.createElement(Probe)));
  assert.equal(count.orderCount, 0);
  assert.deepEqual(requests, ["3", "3", "4"]);
  await renderer.act(async () => root.unmount());
});
