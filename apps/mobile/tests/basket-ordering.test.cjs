const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const typescript = require("typescript");

const loadModule = (filename, mocks = {}) => {
  const source = typescript.transpileModule(
    fs.readFileSync(path.join(__dirname, "../src", filename), "utf8"),
    {
      compilerOptions: {
        module: typescript.ModuleKind.CommonJS,
        target: typescript.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const module = { exports: {} };

  vm.runInNewContext(source, {
    module,
    exports: module.exports,
    require: (name) => mocks[name],
  });

  return module.exports;
};

const grouping = loadModule("features/app/basket/groupBasketItems.ts", {
  "@/src/config/supabaseClient": {},
  "@/src/features/app/ordering/pricing": loadModule(
    "features/app/ordering/pricing.ts",
  ),
  "@palenque/shared-utils": { getInitials: () => "MV" },
});

const cartRow = (id, vendorId, addedAt) => ({
  id,
  added_at: addedAt,
  product_id: id,
  quantity: 1,
  portion_grams: 0,
  unit_price: 100,
  products: {
    name: "Fresh produce",
    vendor_id: vendorId,
    price: 100,
    stock: 10,
    status: "active",
    allows_portions: false,
    image_path: null,
    units: { name: "piece" },
    vendors: { vendor_status: "approved" },
  },
});

test("a vendor's newest addition determines its position without rearranging its products", () => {
  const rows = [
    cartRow(1, 10, "2026-12-12T01:00:00Z"),
    cartRow(2, 20, "2026-12-12T02:00:00Z"),
    cartRow(3, 30, "2026-12-12T03:00:00Z"),
  ];

  assert.deepEqual(
    Array.from(grouping.groupBasketItems(rows), (group) => group.vendorId),
    [30, 20, 10],
  );

  rows.push(cartRow(4, 10, "2026-12-12T04:00:00Z"));
  const groups = grouping.groupBasketItems(rows);

  assert.deepEqual(
    Array.from(groups, (group) => group.vendorId),
    [10, 30, 20],
  );
  assert.deepEqual(
    Array.from(groups[0].items, (item) => item.id),
    [1, 4],
  );
  assert.equal(groups[0].subtotal, 200);
  assert.deepEqual(
    rows.map((row) => row.id),
    [1, 2, 3, 4],
  );
});

test("addition timestamps take precedence over IDs and equal timestamps have stable order", () => {
  const rows = [
    cartRow(30, 30, "2026-12-12T01:00:00Z"),
    cartRow(10, 10, "2026-12-12T03:00:00Z"),
    cartRow(20, 20, "2026-12-12T03:00:00Z"),
  ];

  assert.deepEqual(
    Array.from(grouping.groupBasketItems(rows), (group) => group.vendorId),
    [20, 10, 30],
  );
});

test("new additions on later basket pages still move their vendor group first", async () => {
  const rows = Array.from({ length: 101 }, (_, index) =>
    cartRow(index + 1, 20, "2026-12-12T02:00:00Z"),
  );
  rows[0] = cartRow(1, 10, "2026-12-12T01:00:00Z");
  rows.push(cartRow(102, 10, "2026-12-12T03:00:00Z"));
  const cursors = [];
  let cursor = 0;
  let limit = 0;
  let selectedColumns;
  const query = {
    select: (columns) => {
      selectedColumns = columns;
      return query;
    },
    eq: () => query,
    gt: (column, value) => {
      assert.equal(column, "id");
      cursor = value;
      cursors.push(value);
      return query;
    },
    order: () => query,
    limit: (value) => {
      limit = value;
      return query;
    },
    overrideTypes: async () => ({
      data: rows.filter((row) => row.id > cursor).slice(0, limit),
      error: null,
    }),
  };
  const reader = loadModule("features/app/basket/readBasket.ts", {
    "@/src/config/supabaseClient": {
      supabase: {
        from: (table) =>
          table === "carts"
            ? {
                select: () => ({
                  eq: () => ({
                    maybeSingle: async () => ({ data: { id: 1 }, error: null }),
                  }),
                }),
              }
            : query,
      },
    },
  });
  const savedRows = await reader.readBasket("buyer", () => true);

  assert.equal(savedRows.length, 102);
  assert.match(selectedColumns, /\badded_at\b/);
  assert.deepEqual(cursors, [0, 100]);
  assert.deepEqual(
    Array.from(grouping.groupBasketItems(savedRows), (group) => group.vendorId),
    [10, 20],
  );
});
