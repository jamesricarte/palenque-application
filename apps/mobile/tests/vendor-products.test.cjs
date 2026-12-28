const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const typescript = require("typescript");
const { webcrypto } = require("node:crypto");
const functionDirectory = path.resolve(
  __dirname,
  "../../../supabase/functions/vendor-products",
);
const modules = new Map();

const loadTypeScript = (filename) => {
  if (modules.has(filename)) return modules.get(filename);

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
      Request,
      Response,
      Blob,
      URL,
      TextEncoder,
      TextDecoder,
      atob,
      btoa,
      crypto: webcrypto,
      console: { error() {} },
      require(moduleName) {
        return loadTypeScript(path.resolve(path.dirname(filename), moduleName));
      },
    },
    { filename },
  );
  modules.set(filename, loadedModule.exports);

  return loadedModule.exports;
};
const { createVendorProductsHandler } = loadTypeScript(
  path.join(functionDirectory, "handler.ts"),
);
const { signCleanupToken } = loadTypeScript(
  path.join(functionDirectory, "cleanupToken.ts"),
);
const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]).toString(
  "base64",
);
const originalPath = "product-images/vendor-10/original.png";
const accessToken = (account, role = "authenticated") =>
  `header.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.${account}`;
const fields = {
  name: "Fresh tuna",
  category: 6,
  price: 190.5,
  unit: 1,
  stock: 8,
  status: "active",
};

const createBackend = (previousCleanupSecrets = []) => {
  const original = {
    id: 1,
    vendor_id: 10,
    ...fields,
    image_path: originalPath,
    created_at: "2026-12-01T00:00:00Z",
  };
  const state = {
    tables: {
      products: [
        original,
        {
          ...original,
          id: 2,
          vendor_id: 11,
          name: "Foreign product",
          image_path: "product-images/vendor-11/other.png",
        },
      ],
      users: [
        { user_id: "owner", status: "active" },
        { user_id: "foreign", status: "active" },
        { user_id: "consumer", status: "active" },
        { user_id: "inactive", status: "suspended" },
      ],
      vendors: [
        { id: 10, user_id: "owner", vendor_status: "approved" },
        { id: 11, user_id: "foreign", vendor_status: "approved" },
        { id: 12, user_id: "inactive", vendor_status: "approved" },
        { id: 13, user_id: "consumer", vendor_status: "approved" },
      ],
      categories: [
        { id: 6, name: "Seafood" },
        { id: 8, name: "Vegetables" },
      ],
      units: [
        { id: 1, name: "kg" },
        { id: 2, name: "pc" },
      ],
      cart_items: [
        { id: 1, product_id: 1 },
        { id: 2, product_id: 2 },
      ],
      order_items: [
        { id: 1, product_id: 1, product_name: "Historical tuna", quantity: 2 },
      ],
    },
    files: new Set([originalPath]),
    removals: [],
    uploads: [],
    operations: [],
    failedRemovalPaths: new Set(),
    failEveryRemoval: false,
    failProductUpdate: false,
    failProductInsert: false,
    failImageUpload: false,
    failBasketCleanup: false,
  };
  const admin = {
    auth: {
      async getUser(token) {
        const account = ["owner", "foreign", "consumer", "inactive"].find(
          (name) => accessToken(name) === token,
        );
        const userId =
          token === accessToken("owner", "palenque_phone_pending")
            ? "owner"
            : account;

        return userId
          ? { data: { user: { id: userId } }, error: null }
          : { data: { user: null }, error: new Error("Invalid JWT") };
      },
    },
    async rpc(name, args) {
      assert.equal(name, "has_mobile_role");
      assert.equal(args.required_role, "vendor");
      return {
        data: ["owner", "foreign"].includes(args.actor_id),
        error: null,
      };
    },
    from(table) {
      let operation = "select";
      let selectedColumns = "";
      let values;
      let head = false;
      let singular = false;
      let range;
      const filters = [];
      const query = {
        select(columns, options) {
          selectedColumns = columns;
          head = options?.head ?? false;
          return query;
        },
        eq(column, value) {
          filters.push((row) => column === "image_paths" && typeof value === "string" && value.startsWith("{") ? JSON.stringify(row[column]) === JSON.stringify(JSON.parse("[" + value.slice(1, -1) + "]")) : row[column] === value);
          return query;
        },
        contains(column, value) {
          filters.push((row) => (row[column] ?? (row.image_path ? [row.image_path] : [])).includes(value[0]));
          return query;
        },
        neq(column, value) {
          filters.push((row) => row[column] !== value);
          return query;
        },
        or(expression) {
          const cursor = expression.match(
            /^created_at\.lt\.([^,]+),and\(created_at\.eq\.([^,]+),id\.lt\.(\d+)\)$/,
          );
          assert.ok(cursor);
          const [, before, equal, id] = cursor;
          assert.equal(before, equal);
          filters.push((row) => {
            const rowTimestamp = Date.parse(row.created_at);
            const beforeTimestamp = Date.parse(before);

            return rowTimestamp < beforeTimestamp ||
              (rowTimestamp === beforeTimestamp && row.id < Number(id));
          });
          return query;
        },
        is(column, value) {
          filters.push((row) => column === "image_paths" && typeof value === "string" && value.startsWith("{") ? JSON.stringify(row[column]) === JSON.stringify(JSON.parse("[" + value.slice(1, -1) + "]")) : row[column] === value);
          return query;
        },
        order() {
          return query;
        },
        limit(limit) {
          range = [0, limit - 1];
          return query;
        },
        range(start, end) {
          range = [start, end];
          return query;
        },
        maybeSingle() {
          singular = true;
          return query;
        },
        insert(fields) {
          operation = "insert";
          values = fields;
          return query;
        },
        update(fields) {
          operation = "update";
          values = fields;
          return query;
        },
        delete() {
          operation = "delete";
          return query;
        },
        then(resolve, reject) {
          state.operations.push({ table, operation, values });

          if (
            table === "products" &&
            operation === "insert" &&
            state.failProductInsert
          )
            return Promise.resolve({
              data: null,
              error: new Error("DB unavailable"),
            }).then(resolve, reject);

          if (operation === "insert")
            state.tables[table].push({
              id: Math.max(...state.tables[table].map((row) => row.id)) + 1,
              created_at: new Date().toISOString(),
              ...values,
            });

          if (
            table === "products" &&
            operation === "update" &&
            state.failProductUpdate
          )
            return Promise.resolve({
              data: null,
              error: new Error("DB unavailable"),
            }).then(resolve, reject);
          if (
            table === "cart_items" &&
            operation === "delete" &&
            state.failBasketCleanup
          )
            return Promise.resolve({
              data: null,
              error: new Error("Basket cleanup unavailable"),
            }).then(resolve, reject);

          let rows =
            operation === "insert"
              ? [state.tables[table].at(-1)]
              : state.tables[table].filter((row) =>
                  filters.every((filter) => filter(row)),
                );

          if (operation === "update")
            rows.forEach((row) => Object.assign(row, values));
          if (operation === "delete")
            state.tables[table] = state.tables[table].filter(
              (row) => !rows.includes(row),
            );
          const count = rows.length;

          if (range) rows = rows.slice(range[0], range[1] + 1);
          if (table === "products") {
            rows = rows.map((row) => ({
              ...row,
              ...(selectedColumns.includes("categories(name)")
                ? {
                    categories:
                      state.tables.categories.find(
                        (category) => category.id === row.category,
                      ) ?? null,
                  }
                : {}),
              ...(selectedColumns.includes("units(name)")
                ? {
                    units:
                      state.tables.units.find((unit) => unit.id === row.unit) ??
                      null,
                  }
                : {}),
            }));
          }
          const data = head
            ? null
            : singular
              ? rows[0]
                ? { ...rows[0] }
                : null
              : rows.map((row) => ({ ...row }));

          return Promise.resolve({ data, count, error: null }).then(
            resolve,
            reject,
          );
        },
      };

      return query;
    },
    storage: {
      from() {
        return {
          getPublicUrl(imagePath) {
            return {
              data: { publicUrl: `http://storage/products/${imagePath}` },
            };
          },
          async upload(imagePath) {
            state.uploads.push(imagePath);
            if (state.failImageUpload)
              return { error: new Error("Upload unavailable") };
            state.files.add(imagePath);
            return { error: null };
          },
          async remove(imagePaths) {
            state.removals.push(...imagePaths);

            if (
              state.failEveryRemoval ||
              imagePaths.some((imagePath) =>
                state.failedRemovalPaths.has(imagePath),
              )
            )
              return { error: new Error("Storage unavailable") };

            imagePaths.forEach((imagePath) => state.files.delete(imagePath));

            return { error: null };
          },
        };
      },
    },
  };
  const handler = createVendorProductsHandler(
    admin,
    "test-cleanup-secret",
    previousCleanupSecrets,
  );
  const request = async (
    method = "GET",
    body,
    query = "",
    account = "owner",
    role = "authenticated",
  ) => {
    const response = await handler(
      new Request(`http://localhost/vendor-products${query}`, {
        method,
        headers: {
          ...(account
            ? { Authorization: `Bearer ${accessToken(account, role)}` }
            : {}),
          "Content-Type": "application/json",
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    );

    return { status: response.status, data: await response.json() };
  };

  return { state, request };
};

test("vendor product endpoint authenticates account and derives ownership rather than trusting client vendor IDs", async () => {
  const backend = createBackend();

  assert.equal((await backend.request("GET", undefined, "", null)).status, 401);
  assert.equal(
    (await backend.request("GET", undefined, "", "invalid")).status,
    401,
  );
  assert.equal(
    (
      await backend.request(
        "GET",
        undefined,
        "",
        "owner",
        "palenque_phone_pending",
      )
    ).status,
    401,
  );
  assert.equal(
    (await backend.request("GET", undefined, "", "consumer")).status,
    403,
  );
  assert.equal(
    (await backend.request("GET", undefined, "", "inactive")).status,
    403,
  );
  assert.equal(
    (await backend.request("GET", undefined, "?productId=2")).status,
    404,
  );
  assert.equal(
    (await backend.request("PATCH", { productId: 2, ...fields, vendor_id: 10 }))
      .status,
    404,
  );
  assert.equal((await backend.request("DELETE", { productId: 2 })).status, 404);
  const result = await backend.request("GET", undefined, "?vendorId=11");

  assert.equal(result.status, 200);
  assert.deepEqual(
    result.data.products.map((product) => product.id),
    [1],
  );
  assert.equal(
    backend.state.operations.some(
      (operation) => operation.operation !== "select",
    ),
    false,
  );
});

test("owner list pagination and category filtering hide deleted records and provide live categories and units", async () => {
  const backend = createBackend();
  const original = backend.state.tables.products[0];

  backend.state.tables.products.push(
    { ...original, id: 3, category: 8 },
    { ...original, id: 4, status: "deleted" },
  );
  const page = await backend.request("GET", undefined, "?limit=1");

  assert.equal(page.data.hasMore, true);
  assert.equal(page.data.products.length, 1);
  const category = await backend.request("GET", undefined, "?category=8");

  assert.deepEqual(
    category.data.products.map((product) => product.id),
    [3],
  );
  assert.deepEqual(category.data.categories, [
    { id: 6, name: "Seafood" },
    { id: 8, name: "Vegetables" },
  ]);
  assert.deepEqual(category.data.units, [
    { id: 1, name: "kg" },
    { id: 2, name: "pc" },
  ]);
  assert.equal(
    (await backend.request("GET", undefined, "?category=Imaginary")).status,
    400,
  );
  assert.equal(
    (await backend.request("GET", undefined, "?offset=-1")).status,
    400,
  );
  assert.equal(
    (await backend.request("GET", undefined, "?limit=500")).status,
    400,
  );
});

test("owner list paginates a category across listing statuses with a timestamp and ID cursor", async () => {
  const backend = createBackend();
  const original = backend.state.tables.products[0];
  const category = 8;

  backend.state.tables.products.push(
    { ...original, id: 3, status: "disabled", category },
    { ...original, id: 4, status: "active", category },
    { ...original, id: 5, category: 6 },
    { ...original, id: 6, category, vendor_id: 11 },
    { ...original, id: 7, status: "deleted", category },
    { ...original, id: 8, status: "suspended", category },
  );

  const filters = new URLSearchParams({ category: String(category) });
  const filtered = await backend.request("GET", undefined, `?${filters}`);
  assert.deepEqual(filtered.data.products.map((product) => product.id), [3, 4, 8]);

  filters.set("beforeCreatedAt", original.created_at);
  filters.set("beforeId", "4");
  const nextPage = await backend.request("GET", undefined, `?${filters}`);
  assert.deepEqual(nextPage.data.products.map((product) => product.id), [3]);

  assert.equal(
    (await backend.request("GET", undefined, "?beforeId=4")).status,
    400,
  );
  filters.set("beforeCreatedAt", "invalid");
  assert.equal(
    (await backend.request("GET", undefined, `?${filters}`)).status,
    400,
  );
});

test("invalid edits and forged fields never mutate products or storage", async () => {
  const invalidFields = [
    { name: " " },
    { category: "Seafood" },
    { category: "6" },
    { category: 99 },
    { category: 0 },
    { category: 6.5 },
    { unit: "kg" },
    { unit: "1" },
    { unit: 99 },
    { unit: 0 },
    { unit: 1.5 },
    { price: -1 },
    { price: 1.234 },
    { stock: -1 },
    { stock: 1.0001 },
    { unit: 2, stock: 1.5 },
    { unit: 2, allowsPortions: true },
    { allowsPortions: "true" },
    { description: "x".repeat(1001) },
    { status: "deleted" },
    { vendor_id: 11 },
    { image_path: "another-file" },
    { image: { base64: "not image", contentType: "image/png" } },
    { image: { base64: png, contentType: "image/jpeg" } },
  ];

  for (const invalid of invalidFields) {
    const backend = createBackend();
    const result = await backend.request("PATCH", {
      productId: 1,
      ...fields,
      ...invalid,
    });

    assert.equal(result.status, 400, JSON.stringify(invalid));
    assert.equal(backend.state.uploads.length, 0);
    assert.equal(
      backend.state.operations.some(
        (operation) => operation.operation !== "select",
      ),
      false,
    );
  }
});

test("availability and stock updates persist while suspended or deleted products cannot be edited", async () => {
  const backend = createBackend();
  const updated = await backend.request("PATCH", {
    productId: 1,
    ...fields,
    stock: 0,
    status: "disabled",
  });

  assert.equal(updated.status, 200);
  assert.equal(updated.data.product.stock, 0);
  assert.equal(updated.data.product.status, "disabled");
  backend.state.tables.products[0].status = "suspended";
  assert.equal(
    (await backend.request("PATCH", { productId: 1, ...fields })).status,
    409,
  );
  backend.state.tables.products[0].status = "deleted";
  assert.equal(
    (await backend.request("PATCH", { productId: 1, ...fields })).status,
    409,
  );
});

test("replacement uploads a new image and removes the previous image only after successful persistence", async () => {
  const backend = createBackend();
  const result = await backend.request("PATCH", {
    productId: 1,
    ...fields,
    image: { base64: png, contentType: "image/png" },
  });

  assert.equal(result.status, 200);
  assert.match(
    result.data.product.image_path,
    /^product-images\/vendor-10\/.+\.png$/,
  );
  assert.equal(backend.state.files.has(originalPath), false);
  assert.equal(backend.state.files.has(result.data.product.image_path), true);
  assert.equal(backend.state.uploads.length, 1);
});

test("failed persistence cleans the staged image and retains the original image and product", async () => {
  const backend = createBackend();

  backend.state.failProductUpdate = true;
  const result = await backend.request("PATCH", {
    productId: 1,
    ...fields,
    name: "Changed",
    image: { base64: png, contentType: "image/png" },
  });

  assert.equal(result.status, 503);
  assert.equal(backend.state.files.has(originalPath), true);
  assert.equal(backend.state.files.has(backend.state.uploads[0]), false);
  assert.equal(backend.state.tables.products[0].name, fields.name);
  assert.equal(backend.state.tables.products[0].image_path, originalPath);
});

test("old-image cleanup failures return a signed retry scoped to the same authenticated vendor and product", async () => {
  const backend = createBackend();

  backend.state.failedRemovalPaths.add(originalPath);
  const result = await backend.request("PATCH", {
    productId: 1,
    ...fields,
    image: { base64: png, contentType: "image/png" },
  });

  assert.equal(result.status, 503);
  assert.equal(result.data.code, "IMAGE_CLEANUP_PENDING");
  assert.equal(backend.state.files.has(originalPath), true);
  assert.notEqual(backend.state.tables.products[0].image_path, originalPath);
  assert.equal(
    (
      await backend.request(
        "PATCH",
        { productId: 2, cleanupToken: result.data.cleanupToken },
        "",
        "foreign",
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await backend.request("PATCH", {
        productId: 1,
        cleanupToken: `${result.data.cleanupToken}x`,
      })
    ).status,
    400,
  );
  backend.state.failedRemovalPaths.clear();
  const retry = await backend.request("PATCH", {
    productId: 1,
    cleanupToken: result.data.cleanupToken,
  });

  assert.equal(retry.status, 200);
  assert.equal(retry.data.committed, true);
  assert.equal(backend.state.files.has(originalPath), false);
  assert.equal(backend.state.uploads.length, 1);
});

test("pending cleanup tokens signed with the previous secret remain valid", async () => {
  const backend = createBackend(["previous-cleanup-secret"]);
  const imagePath = "product-images/vendor-10/pending-cleanup.png";
  const cleanupToken = await signCleanupToken(
    { vendorId: 10, productId: 1, imagePath, committed: false },
    "previous-cleanup-secret",
  );

  backend.state.files.add(imagePath);

  const result = await backend.request("PATCH", {
    productId: 1,
    cleanupToken,
  });

  assert.equal(result.status, 200);
  assert.equal(result.data.committed, false);
  assert.equal(backend.state.files.has(imagePath), false);
});

test("staged-image cleanup can be retried after a failed edit without claiming the edit succeeded", async () => {
  const backend = createBackend();

  backend.state.failProductUpdate = true;
  backend.state.failEveryRemoval = true;
  const result = await backend.request("PATCH", {
    productId: 1,
    ...fields,
    image: { base64: png, contentType: "image/png" },
  });

  assert.equal(result.status, 503);
  assert.equal(result.data.code, "IMAGE_CLEANUP_PENDING");
  backend.state.failEveryRemoval = false;
  const retry = await backend.request("PATCH", {
    productId: 1,
    cleanupToken: result.data.cleanupToken,
  });

  assert.equal(retry.data.committed, false);
  assert.equal(backend.state.files.has(originalPath), true);
  assert.equal(backend.state.files.has(backend.state.uploads[0]), false);
  assert.equal(backend.state.tables.products[0].image_path, originalPath);
});

test("removal preserves historical order items while removing basket references and images", async () => {
  const backend = createBackend();
  const result = await backend.request("DELETE", { productId: 1 });

  assert.equal(result.status, 200);
  assert.equal(result.data.deleted, true);
  assert.equal(backend.state.tables.products[0].status, "deleted");
  assert.equal(backend.state.tables.products[0].stock, 0);
  assert.equal(backend.state.tables.products[0].image_path, null);
  assert.equal(backend.state.files.has(originalPath), false);
  assert.deepEqual(backend.state.tables.cart_items, [{ id: 2, product_id: 2 }]);
  assert.equal(
    backend.state.tables.order_items[0].product_name,
    "Historical tuna",
  );
  assert.equal(
    backend.state.operations.some(
      (operation) =>
        operation.table === "products" && operation.operation === "delete",
    ),
    false,
  );
  assert.equal((await backend.request("DELETE", { productId: 1 })).status, 200);
});

test("storage removal failure retains an owner-visible tombstone so cleanup can safely be retried", async () => {
  const backend = createBackend();

  backend.state.failedRemovalPaths.add(originalPath);
  const result = await backend.request("DELETE", { productId: 1 });

  assert.equal(result.status, 503);
  assert.equal(result.data.code, "DELETE_CLEANUP_PENDING");
  assert.equal(result.data.product.status, "deleted");
  assert.equal(result.data.product.image_path, originalPath);
  assert.equal(
    (await backend.request("GET", undefined, "?productId=1")).data.product
      .image_path,
    originalPath,
  );
  assert.equal((await backend.request("GET")).data.products.length, 0);
  backend.state.failedRemovalPaths.clear();
  assert.equal((await backend.request("DELETE", { productId: 1 })).status, 200);
  assert.equal(backend.state.tables.products[0].image_path, null);
});

test("storage deletion rejects foreign legacy paths and retains shared images used by live products", async () => {
  const backend = createBackend();

  backend.state.tables.products[0].image_path =
    "product-images/vendor-11/other.png";
  assert.equal((await backend.request("DELETE", { productId: 1 })).status, 409);
  assert.equal(backend.state.tables.products[0].status, "active");
  assert.equal(backend.state.removals.length, 0);
  backend.state.tables.products[0].image_path = originalPath;
  backend.state.tables.products.push({
    ...backend.state.tables.products[0],
    id: 3,
  });
  assert.equal((await backend.request("DELETE", { productId: 1 })).status, 200);
  assert.equal(backend.state.files.has(originalPath), true);
  assert.equal(backend.state.removals.length, 0);
});

test("suspended products can be removed without reactivating or editing them", async () => {
  const backend = createBackend();

  backend.state.tables.products[0].status = "suspended";
  assert.equal((await backend.request("DELETE", { productId: 1 })).status, 200);
  assert.equal(backend.state.tables.products[0].status, "deleted");
});

test("status-only availability preserves current stock, price, details, and image", async () => {
  const backend = createBackend();
  const current = backend.state.tables.products[0];

  current.stock = 3;
  current.price = 215;
  current.name = "Recently updated tuna";
  const result = await backend.request("PATCH", {
    productId: 1,
    status: "disabled",
  });

  assert.equal(result.status, 200);
  assert.equal(result.data.product.status, "disabled");
  assert.equal(result.data.product.stock, 3);
  assert.equal(result.data.product.price, 215);
  assert.equal(result.data.product.name, "Recently updated tuna");
  assert.equal(result.data.product.image_path, originalPath);
  assert.equal(backend.state.uploads.length, 0);
  assert.equal(backend.state.removals.length, 0);
  current.status = "suspended";
  assert.equal(
    (await backend.request("PATCH", { productId: 1, status: "active" })).status,
    409,
  );
  current.status = "deleted";
  assert.equal(
    (await backend.request("PATCH", { productId: 1, status: "active" })).status,
    409,
  );
  current.status = "active";
  assert.equal(
    (await backend.request("PATCH", { productId: 1, status: "suspended" }))
      .status,
    400,
  );
  assert.equal(
    (await backend.request("PATCH", { productId: 2, status: "disabled" }))
      .status,
    404,
  );
});

test("portion listings persist descriptions and keep concurrent stock decrements", async () => {
  const backend = createBackend();
  const current = backend.state.tables.products[0];
  current.stock = 7.75;

  const enabled = await backend.request("PATCH", {
    productId: 1,
    ...fields,
    expectedStock: 8,
    description: " Fresh tuna, cleaned this morning. ",
    allowsPortions: true,
  });

  assert.equal(enabled.status, 200);
  assert.equal(enabled.data.product.stock, 7.75);
  assert.equal(enabled.data.product.allows_portions, true);
  assert.equal(
    enabled.data.product.description,
    "Fresh tuna, cleaned this morning.",
  );

  const stale = await backend.request("PATCH", {
    productId: 1,
    ...fields,
    stock: 10,
    expectedStock: 8,
  });

  assert.equal(stale.status, 409);
  assert.equal(current.stock, 7.75);

  const legacy = await backend.request("PATCH", {
    productId: 1,
    ...fields,
    stock: 7.75,
  });

  assert.equal(legacy.status, 200);
  assert.equal(legacy.data.product.allows_portions, true);
  assert.equal(
    legacy.data.product.description,
    enabled.data.product.description,
  );

  const disabled = await backend.request("PATCH", {
    productId: 1,
    ...fields,
    stock: 7.75,
    expectedStock: 7.75,
    description: " ",
    allowsPortions: false,
  });

  assert.equal(disabled.status, 200);
  assert.equal(disabled.data.product.stock, 7.75);
  assert.equal(disabled.data.product.allows_portions, false);
  assert.equal(disabled.data.product.description, null);
});

test("numeric category and unit references stay stable when display names change", async () => {
  const backend = createBackend();

  backend.state.tables.categories[0].name = "Fresh Seafood";
  backend.state.tables.units[0].name = "kilogram";
  const detail = await backend.request("GET", undefined, "?productId=1");

  assert.equal(detail.status, 200);
  assert.equal(detail.data.product.category, 6);
  assert.equal(detail.data.product.unit, 1);
  assert.equal(detail.data.product.category_name, "Fresh Seafood");
  assert.equal(detail.data.product.unit_name, "kilogram");
  const updated = await backend.request("PATCH", {
    productId: 1,
    ...fields,
    category: 8,
    unit: 2,
  });

  assert.equal(updated.status, 200);
  assert.equal(updated.data.product.category, 8);
  assert.equal(updated.data.product.unit, 2);
  assert.equal(updated.data.product.category_name, "Vegetables");
  assert.equal(updated.data.product.unit_name, "pc");
  assert.equal(backend.state.tables.products[0].category, 8);
  assert.equal(backend.state.tables.products[0].unit, 2);
  assert.equal(
    (await backend.request("GET", undefined, "?category=Seafood")).status,
    400,
  );
  assert.equal(
    (await backend.request("GET", undefined, "?category=99")).status,
    400,
  );
});

test("creation derives the vendor, preserves explicit stock, and stores unique validated images", async () => {
  const backend = createBackend();
  const { status, ...createFields } = fields;
  const input = {
    ...createFields,
    stock: 0,
    image: { base64: png, contentType: "image/png" },
  };
  const result = await backend.request("POST", input);

  assert.equal(result.status, 201);
  assert.equal(result.data.product.vendor_id, 10);
  assert.equal(result.data.product.stock, 0);
  assert.equal(result.data.product.description, null);
  assert.equal(result.data.product.allows_portions, false);
  assert.equal(result.data.product.status, "active");
  assert.equal(result.data.product.category_name, "Seafood");
  assert.match(
    result.data.product.image_path,
    /^product-images\/vendor-10\/[a-f0-9-]+\.png$/,
  );
  const second = await backend.request("POST", {
    ...input,
    stock: 17.25,
    description: "  Fresh daily.  ",
    allowsPortions: true,
  });

  assert.equal(second.data.product.stock, 17.25);
  assert.equal(second.data.product.description, "Fresh daily.");
  assert.equal(second.data.product.allows_portions, true);
  assert.notEqual(
    result.data.product.image_path,
    second.data.product.image_path,
  );
});

test("creation rejects unauthorized accounts, foreign ownership and invalid fields before uploading", async () => {
  const backend = createBackend();
  const { status, ...createFields } = fields;
  const input = {
    ...createFields,
    image: { base64: png, contentType: "image/png" },
  };

  for (const [token, expected] of [
    [null, 401],
    ["invalid", 401],
    ["consumer", 403],
    ["inactive", 403],
  ])
    assert.equal(
      (await backend.request("POST", input, "", token)).status,
      expected,
    );
  for (const invalid of [
    { vendor_id: 11 },
    { productId: 2 },
    { status: "disabled" },
    { stock: -1 },
    { stock: 1.0001 },
    { unit: 2, stock: 1.5 },
    { unit: 2, allowsPortions: true },
    { category: 99 },
    { price: Infinity },
    { image: undefined },
  ])
    assert.equal(
      (await backend.request("POST", { ...input, ...invalid })).status,
      400,
    );
  assert.equal(backend.state.uploads.length, 0);
  assert.equal(backend.state.tables.products.length, 2);
});

test("failed creation removes staged images and signed cleanup is retryable only by its vendor", async () => {
  const backend = createBackend();
  const { status, ...createFields } = fields;
  const input = {
    ...createFields,
    image: { base64: png, contentType: "image/png" },
  };

  backend.state.failProductInsert = true;
  assert.equal((await backend.request("POST", input)).status, 503);
  assert.equal(backend.state.files.has(backend.state.uploads[0]), false);
  assert.equal(backend.state.tables.products.length, 2);
  backend.state.failEveryRemoval = true;
  const failed = await backend.request("POST", input);

  assert.equal(failed.data.code, "IMAGE_CLEANUP_PENDING");
  assert.equal(
    (
      await backend.request(
        "POST",
        { cleanupToken: failed.data.cleanupToken },
        "",
        "foreign",
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await backend.request("POST", {
        cleanupToken: `${failed.data.cleanupToken}x`,
      })
    ).status,
    400,
  );
  backend.state.failEveryRemoval = false;
  const cleanup = await backend.request("POST", {
    cleanupToken: failed.data.cleanupToken,
  });

  assert.equal(cleanup.status, 200);
  assert.equal(cleanup.data.committed, false);
  assert.equal(backend.state.files.has(backend.state.uploads[1]), false);
  assert.equal(backend.state.tables.products.length, 2);
  backend.state.failProductInsert = false;
  backend.state.failImageUpload = true;
  assert.equal((await backend.request("POST", input)).status, 503);
  assert.equal(backend.state.tables.products.length, 2);
});

test("product galleries preserve order, enforce five photos and remove unused files", async () => {
  const backend = createBackend();
  const { status, ...createFields } = fields;
  const image = { base64: png, contentType: "image/png" };
  const created = await backend.request("POST", { ...createFields, images: [image, image, image] });
  assert.equal(created.status, 201);
  const paths = created.data.product.image_paths;
  assert.equal(paths.length, 3);
  assert.equal(created.data.product.image_path, paths[0]);
  assert.equal(new Set(paths).size, 3);
  const updated = await backend.request("PATCH", {
    ...fields, productId: created.data.product.id,
    images: [{ path: paths[2] }, { path: paths[0] }, image],
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.product.image_path, paths[2]);
  assert.equal(updated.data.product.image_paths.length, 3);
  assert.equal(backend.state.files.has(paths[1]), false);
  const rejected = await backend.request("POST", { ...createFields, images: Array(6).fill(image) });
  assert.equal(rejected.status, 400);
  const removed = await backend.request("DELETE", { productId: created.data.product.id });
  assert.equal(removed.status, 200);
  for (const path of updated.data.product.image_paths) assert.equal(backend.state.files.has(path), false);
});
