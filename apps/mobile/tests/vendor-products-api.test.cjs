const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { createHash } = require("node:crypto");
const typescript = require("typescript");
const featureDirectory = path.resolve(
  __dirname,
  "../src/features/app/vendor-screens/vendor-products",
);

const loadModule = (filename, mocks, globals = {}) => {
  const loadedModule = { exports: {} };
  const source = typescript.transpileModule(
    fs.readFileSync(path.join(featureDirectory, filename), "utf8"),
    {
      compilerOptions: {
        module: typescript.ModuleKind.CommonJS,
        target: typescript.ScriptTarget.ES2022,
      },
    },
  ).outputText;

  vm.runInNewContext(source, {
    module: loadedModule,
    exports: loadedModule.exports,
    ...globals,
    require(moduleName) {
      if (Object.hasOwn(mocks, moduleName)) return mocks[moduleName];

      throw new Error(`Unexpected import ${moduleName}`);
    },
  });

  return loadedModule.exports;
};
const input = {
  productId: 1,
  name: "Tuna",
  category: 5,
  unit: 1,
  price: 190,
  stock: 2,
  status: "active",
  image: { base64: "image", contentType: "image/jpeg" },
};
const product = {
  id: 1,
  name: "Tuna",
  stock: 2,
  status: "active",
  image_path: "product-images/vendor-10/new.jpg",
};
const axiosFailure = (status, data) => ({
  isAxiosError: true,
  response: { status, data },
});

const createApi = (
  responses,
  session = { access_token: "authenticated-token", user: { id: "owner" } },
) => {
  const requests = [];
  const pending = new Map();
  const api = loadModule("api.ts", {
    axios: { isAxiosError: (error) => error?.isAxiosError === true },
    "expo-crypto": {
      CryptoDigestAlgorithm: { SHA256: "SHA256" },
      digestStringAsync: async (algorithm, value) =>
        createHash("sha256").update(value).digest("hex"),
    },
    "@/src/config/supabaseClient": {
      supabase: {
        auth: { getSession: async () => ({ data: { session }, error: null }) },
        storage: {
          from: (bucket) => ({
            getPublicUrl: (imagePath) => ({
              data: {
                publicUrl: `http://10.0.2.2:54321/storage/v1/object/public/${bucket}/${imagePath}`,
              },
            }),
          }),
        },
      },
    },
    "@/src/config/supabaseFunctions": {
      supabaseFunctions: {
        async request(config) {
          requests.push(config);
          const response = responses.shift();

          if (response?.error) throw response.error;
          if (!response) throw new Error("Unexpected API request");

          return { data: response.data };
        },
      },
    },
    "@/src/features/app/vendor-screens/vendor-products/pendingCleanup": {
      readPendingProductCleanup: async (userId, productId) =>
        pending.get(`${userId}-${productId}`) ?? null,
      savePendingProductCleanup: async (userId, productId, value) =>
        pending.set(`${userId}-${productId}`, value),
      clearPendingProductCleanup: async (userId, productId) =>
        pending.delete(`${userId}-${productId}`),
    },
  });

  return { api, requests, pending };
};

test("vendor API sends the current authenticated bearer token and preserves server-side pagination/filter parameters", async () => {
  const client = createApi([
    {
      data: {
        products: [product],
        hasMore: false,
        categories: [{ id: 5, name: "Seafood" }],
        units: [{ id: 1, name: "kg" }],
      },
    },
  ]);
  const result = await client.api.listVendorProducts({
    category: 5,
    offset: 20,
    limit: 10,
  });

  assert.equal(result.products[0].id, 1);
  assert.equal(
    client.requests[0].headers.Authorization,
    "Bearer authenticated-token",
  );
  assert.equal(client.requests[0].params.category, 5);
  assert.equal(client.requests[0].params.offset, 20);
  assert.equal(client.requests[0].params.limit, 10);
});

test("missing or expired sessions display a readable sign-in error", async () => {
  const missing = createApi([], null);

  await assert.rejects(missing.api.getVendorProduct(1), /Please sign in again/);
  assert.equal(missing.requests.length, 0);

  const expired = createApi([
    { error: axiosFailure(401, { error: "Invalid JWT" }) },
  ]);

  await assert.rejects(expired.api.getVendorProduct(1), /Please sign in again/);
});

test("committed image edits retry persisted cleanup without uploading the same image twice", async () => {
  const originalFailure = axiosFailure(503, {
    code: "IMAGE_CLEANUP_PENDING",
    cleanupToken: "signed-token",
    product,
  });
  const client = createApi([
    { error: originalFailure },
    { error: axiosFailure(503, { error: "Storage unavailable" }) },
    { data: { product, committed: true } },
  ]);

  await assert.rejects(
    client.api.updateVendorProduct(input),
    (error) => error === originalFailure,
  );
  assert.equal(client.pending.size, 1);

  const retry = await client.api.updateVendorProduct(input);

  assert.equal(retry.product.image_path, product.image_path);
  assert.equal(client.requests.length, 3);
  assert.equal(
    client.requests.filter((request) => request.data.image !== undefined)
      .length,
    1,
  );
  assert.equal(client.requests[2].data.cleanupToken, "signed-token");
  assert.equal(client.pending.size, 0);
});

test("uncommitted edits finish staged cleanup and then submit the proposed changes on retry", async () => {
  const originalFailure = axiosFailure(503, {
    code: "IMAGE_CLEANUP_PENDING",
    cleanupToken: "staged-token",
    product,
  });
  const client = createApi([
    { error: originalFailure },
    { error: axiosFailure(503, { error: "Storage unavailable" }) },
    { data: { product, committed: false } },
    { data: { product: { ...product, name: "Updated tuna" } } },
  ]);

  await assert.rejects(
    client.api.updateVendorProduct(input),
    (error) => error === originalFailure,
  );
  const retry = await client.api.updateVendorProduct({
    ...input,
    name: "Updated tuna",
  });

  assert.equal(client.requests[2].data.cleanupToken, "staged-token");
  assert.equal(client.requests[3].data.name, "Updated tuna");
  assert.equal(retry.product.name, "Updated tuna");
  assert.equal(client.pending.size, 0);
});

test("a successful immediate cleanup completes a committed edit transparently", async () => {
  const client = createApi([
    {
      error: axiosFailure(503, {
        code: "IMAGE_CLEANUP_PENDING",
        cleanupToken: "signed-token",
        product,
      }),
    },
    { data: { product, committed: true } },
  ]);
  const result = await client.api.updateVendorProduct(input);

  assert.equal(result.product.id, 1);
  assert.equal(client.requests.length, 2);
  assert.equal(client.pending.size, 0);
});

test("native pending cleanup survives module reloads and stays scoped to the signed-in account", async () => {
  const storage = new Map();
  const mocks = {
    "react-native": { Platform: { OS: "android" } },
    "expo-secure-store": {
      getItemAsync: async (key) => storage.get(key) ?? null,
      setItemAsync: async (key, value) => {
        assert.match(key, /^[\w.-]+$/);
        storage.set(key, value);
      },
      deleteItemAsync: async (key) => storage.delete(key),
    },
  };
  const original = loadModule("pendingCleanup.ts", mocks);

  await original.savePendingProductCleanup("owner-uuid", 1, {
    cleanupToken: "token",
    requestHash: "hash",
  });

  const reloaded = loadModule("pendingCleanup.ts", mocks);

  assert.equal(
    (await reloaded.readPendingProductCleanup("owner-uuid", 1)).cleanupToken,
    "token",
  );
  assert.equal(
    await reloaded.readPendingProductCleanup("different-owner", 1),
    null,
  );
  await reloaded.clearPendingProductCleanup("owner-uuid", 1);
  assert.equal(await reloaded.readPendingProductCleanup("owner-uuid", 1), null);
});

test("web pending cleanup uses browser storage and tolerates server rendering without window", async () => {
  const storage = new Map();
  const mocks = {
    "react-native": { Platform: { OS: "web" } },
    "expo-secure-store": {},
  };
  const browser = {
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
  };
  const original = loadModule("pendingCleanup.ts", mocks, { window: browser });

  await original.savePendingProductCleanup("owner", 1, {
    cleanupToken: "token",
    requestHash: "hash",
  });

  const reloaded = loadModule("pendingCleanup.ts", mocks, { window: browser });

  assert.equal(
    (await reloaded.readPendingProductCleanup("owner", 1)).cleanupToken,
    "token",
  );
  await reloaded.clearPendingProductCleanup("owner", 1);
  assert.equal(storage.size, 0);

  const server = loadModule("pendingCleanup.ts", mocks);

  assert.equal(await server.readPendingProductCleanup("owner", 1), null);
  await server.savePendingProductCleanup("owner", 1, {
    cleanupToken: "token",
    requestHash: "hash",
  });
  await server.clearPendingProductCleanup("owner", 1);
});

test("availability API submits only product ID and status with the current bearer token", async () => {
  const client = createApi([
    {
      data: {
        product: { ...product, stock: 1, price: 250, status: "disabled" },
      },
    },
  ]);
  const result = await client.api.setVendorProductAvailability(1, "disabled");

  assert.equal(client.requests[0].method, "PATCH");
  assert.deepEqual(Object.keys(client.requests[0].data).sort(), [
    "productId",
    "status",
  ]);
  assert.equal(client.requests[0].data.productId, 1);
  assert.equal(client.requests[0].data.status, "disabled");
  assert.equal(
    client.requests[0].headers.Authorization,
    "Bearer authenticated-token",
  );
  assert.equal(result.product.stock, 1);
  assert.equal(result.product.price, 250);
});

test("all product responses rebuild image URLs from configured client storage instead of trusting server hosts", async () => {
  const internalProduct = {
    ...product,
    imageUrl: `http://kong:8000/storage/v1/object/public/products/${product.image_path}`,
  };
  const spoofedProduct = {
    ...product,
    imageUrl: "https://untrusted.example/another-image.jpg",
  };
  const client = createApi([
    {
      data: {
        product: internalProduct,
        categories: [{ id: 5, name: "Seafood" }],
        units: [{ id: 1, name: "kg" }],
      },
    },
    {
      data: {
        products: [
          spoofedProduct,
          { ...spoofedProduct, id: 2, image_path: null },
        ],
        hasMore: false,
        categories: [{ id: 5, name: "Seafood" }],
        units: [{ id: 1, name: "kg" }],
      },
    },
    { data: { product: internalProduct } },
    { data: { product: spoofedProduct } },
  ]);
  const detail = await client.api.getVendorProduct(1);
  const list = await client.api.listVendorProducts();
  const edit = await client.api.updateVendorProduct(input);
  const availability = await client.api.setVendorProductAvailability(
    1,
    "disabled",
  );
  const expectedUrl = `http://10.0.2.2:54321/storage/v1/object/public/products/${product.image_path}`;

  for (const responseProduct of [
    detail.product,
    list.products[0],
    edit.product,
    availability.product,
  ]) {
    assert.equal(responseProduct.imageUrl, expectedUrl);
    assert.equal(
      new URL(responseProduct.imageUrl).origin,
      "http://10.0.2.2:54321",
    );
    assert.equal(responseProduct.image_path, product.image_path);
  }
  assert.equal(list.products[1].imageUrl, null);
  assert.equal(detail.categories[0].name, "Seafood");
  assert.equal(list.hasMore, false);
  assert.equal(internalProduct.imageUrl.startsWith("http://kong:8000"), true);
  assert.equal(
    spoofedProduct.imageUrl,
    "https://untrusted.example/another-image.jpg",
  );
});

test("creation API authenticates POST and normalizes created image URLs", async () => {
  const client = createApi([{ data: { product } }]);
  const { productId, status, ...createInput } = input;
  const result = await client.api.createVendorProduct(createInput);

  assert.equal(client.requests[0].method, "POST");
  assert.equal(
    client.requests[0].headers.Authorization,
    "Bearer authenticated-token",
  );
  assert.equal(client.requests[0].data.stock, 2);
  assert.equal(Object.hasOwn(client.requests[0].data, "vendor_id"), false);
  assert.match(result.product.imageUrl, /10\.0\.2\.2:54321/);
});

test("creation retains failed image cleanup and completes it before another insert", async () => {
  const failure = axiosFailure(503, {
    code: "IMAGE_CLEANUP_PENDING",
    cleanupToken: "creation-token",
  });
  const client = createApi([
    { error: failure },
    { error: axiosFailure(503, { error: "storage unavailable" }) },
    { data: { committed: false } },
    { data: { product } },
  ]);
  const { productId, status, ...createInput } = input;

  await assert.rejects(client.api.createVendorProduct(createInput));
  assert.equal(client.pending.size, 1);
  const result = await client.api.createVendorProduct(createInput);

  assert.equal(result.product.id, 1);
  assert.equal(client.requests[2].method, "POST");
  assert.equal(client.requests[2].data.cleanupToken, "creation-token");
  assert.equal(client.requests[3].data.name, "Tuna");
  assert.equal(client.pending.size, 0);
});
