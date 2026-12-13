const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const typescript = require("typescript");
const functionDirectory = path.resolve(
  __dirname,
  "../../supabase/functions/popular-vendors",
);

const loadModule = (filename, globals = {}) => {
  const loadedModule = { exports: {} };
  const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
    },
  }).outputText;

  vm.runInNewContext(
    source,
    {
      module: loadedModule,
      exports: loadedModule.exports,
      Date,
      Map,
      Set,
      Request,
      Response,
      URL,
      console,
      ...globals,
    },
    { filename },
  );

  return loadedModule.exports;
};
const ranking = loadModule(path.join(functionDirectory, "ranking.ts"));

test("Manila week begins Monday at midnight even while UTC is Sunday", () => {
  assert.equal(
    ranking.getManilaWeekWindow(new Date("2026-11-29T15:59:59Z")).start,
    "2026-11-22T16:00:00.000Z",
  );
  assert.equal(
    ranking.getManilaWeekWindow(new Date("2026-11-29T16:00:00Z")).start,
    "2026-11-29T16:00:00.000Z",
  );
  assert.equal(
    ranking.getManilaWeekWindow(new Date("2026-12-02T10:00:00Z")).start,
    "2026-11-29T16:00:00.000Z",
  );
});

test("weekly rank counts each order once, then quantity and a stable vendor id", () => {
  const ranked = ranking.rankWeeklyVendors([
    { vendorId: 9, orderId: 1, quantity: 100 },
    { vendorId: 9, orderId: 1, quantity: 100 },
    { vendorId: 2, orderId: 2, quantity: 1 },
    { vendorId: 2, orderId: 3, quantity: 1 },
    { vendorId: 3, orderId: 4, quantity: 1 },
    { vendorId: 3, orderId: 5, quantity: 1 },
    { vendorId: 1, orderId: 6, quantity: 0 },
    { vendorId: 1, orderId: 6, quantity: -10 },
  ]);

  assert.deepEqual(
    Array.from(ranked, (vendor) => vendor.vendorId),
    [2, 3, 9],
  );
  assert.equal(ranked[2].orderCount, 1);
  assert.equal(ranked[2].quantity, 200);
});

test("public endpoint includes the temporary pending-payment exception and omits customer data", async () => {
  let handler;
  const filters = [];
  const sale = {
    id: 1,
    product_id: 12,
    quantity: 2,
    vendor_orders: { vendor_id: 4, order_id: 55 },
  };
  const sales = [
    {
      ...sale,
      vendor_orders: {
        ...sale.vendor_orders,
        orders: { status: "completed", payment_status: "paid" },
      },
    },
    {
      ...sale,
      id: 2,
      vendor_orders: {
        ...sale.vendor_orders,
        order_id: 56,
        orders: { status: "pending_payment", payment_status: "pending" },
      },
    },
    {
      ...sale,
      id: 3,
      vendor_orders: {
        ...sale.vendor_orders,
        order_id: 57,
        orders: { status: "pending_payment", payment_status: "paid" },
      },
    },
    {
      ...sale,
      id: 4,
      vendor_orders: {
        ...sale.vendor_orders,
        order_id: 58,
        orders: { status: "pending_payment", payment_status: "failed" },
      },
    },
    {
      ...sale,
      id: 5,
      vendor_orders: {
        ...sale.vendor_orders,
        order_id: 59,
        orders: { status: "cancelled", payment_status: "pending" },
      },
    },
    {
      ...sale,
      id: 6,
      vendor_orders: {
        ...sale.vendor_orders,
        order_id: 60,
        orders: { status: "processing", payment_status: "pending" },
      },
    },
  ];
  const product = {
    id: 12,
    vendor_id: 4,
    category: 6,
    categories: { name: "Seafood" },
    vendors: {
      users: {
        first_name: "Maria",
        last_name: "Nena",
        profile_image_path: null,
      },
      market_id: 1,
    },
  };
  const supabaseAdmin = {
    from(table) {
      const query = {};

      ["select", "eq", "gte", "lte", "gt", "in", "order"].forEach((method) => {
        query[method] = (...values) => {
          filters.push([table, method, ...values]);
          return query;
        };
      });
      query.or = (expression, options) => {
        assert.equal(
          expression,
          "status.eq.completed,and(status.eq.pending_payment,payment_status.eq.pending)",
        );
        assert.equal(options.foreignTable, "vendor_orders.orders");
        filters.push([table, "or", expression, options.foreignTable]);
        return query;
      };
      query.range = async () => ({
        data:
          table === "order_items"
            ? sales.filter((item) => {
                const order = item.vendor_orders.orders;
                return (
                  order.status === "completed" ||
                  (order.status === "pending_payment" &&
                    order.payment_status === "pending")
                );
              })
            : [product],
        error: null,
      });

      return query;
    },
  };

  loadModule(path.join(functionDirectory, "index.ts"), {
    Deno: {
      serve(callback) {
        handler = callback;
      },
    },
    require(moduleName) {
      if (moduleName.includes("ranking")) return ranking;
      if (moduleName.includes("supabaseAdmin")) return { supabaseAdmin };

      return {};
    },
  });

  const response = await handler(
    new Request("http://localhost/popular-vendors?limit=1000"),
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.vendors[0].id, 4);
  assert.equal(result.vendors[0].orderCount, 2);
  assert.equal(result.vendors[0].firstName, "Maria");
  assert.equal(result.vendors[0].category, "Seafood");
  assert.equal(
    filters.some(
      (filter) =>
        filter[0] === "products" &&
        filter[1] === "select" &&
        filter[2].includes("categories(name)"),
    ),
    true,
  );
  assert.equal(JSON.stringify(result).includes("orderId"), false);
  assert.equal(
    filters.some(
      (filter) =>
        filter[2] === "vendor_orders.status" && filter[3] === "completed",
    ),
    true,
  );
  assert.equal(
    filters.some(
      (filter) =>
        filter[1] === "or" &&
        filter[2] ===
          "status.eq.completed,and(status.eq.pending_payment,payment_status.eq.pending)" &&
        filter[3] === "vendor_orders.orders",
    ),
    true,
  );
  assert.equal(
    filters.some(
      (filter) =>
        filter[2] === "vendor_orders.orders.created_at" && filter[1] === "gte",
    ),
    true,
  );
  assert.equal(
    filters.some(
      (filter) =>
        filter[2] === "vendors.vendor_status" && filter[3] === "approved",
    ),
    true,
  );
  assert.equal(
    (
      await handler(
        new Request("http://localhost/popular-vendors", { method: "POST" }),
      )
    ).status,
    405,
  );
  assert.equal(
    (
      await handler(
        new Request("http://localhost/popular-vendors", { method: "OPTIONS" }),
      )
    ).status,
    200,
  );
});
