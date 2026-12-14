const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const typescript = require("typescript");
const projectRoot = path.resolve(__dirname, "..");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const loadModule = (relativePath, mocks = {}, globals = {}) => {
  const loaded = { exports: {} };
  const source = typescript.transpileModule(
    fs.readFileSync(path.join(projectRoot, relativePath), "utf8"),
    {
      compilerOptions: {
        module: typescript.ModuleKind.CommonJS,
        target: typescript.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  vm.runInNewContext(source, {
    module: loaded,
    exports: loaded.exports,
    console,
    atob,
    ...globals,
    require(moduleName) {
      return Object.hasOwn(mocks, moduleName)
        ? mocks[moduleName]
        : require(require.resolve(moduleName, { paths: [projectRoot] }));
    },
  });
  return loaded.exports;
};
const helpers = loadModule("src/features/app/vendor-products/formHelpers.ts");
const imageHelpers = loadModule(
  "src/features/app/vendor-products/imageHelpers.ts",
);
const pullToRefresh = loadModule("src/hooks/usePullToRefresh.ts");
const product = {
  id: 21,
  vendor_id: 3,
  name: "Fresh tuna",
  category: 5,
  category_name: "Seafood",
  price: 190,
  unit: 2,
  unit_name: "500g",
  stock: 7,
  status: "active",
  image_path: "product-images/vendor-3/original.jpg",
  imageUrl: "https://example.test/original.jpg",
  created_at: "2026-12-03T08:30:00Z",
};
const auth = { isLoading: false, session: { user: { id: "owner" } } };
const getErrorMessage = (error, fallback) => error?.message || fallback;
const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
};
const mountHook = async (useHook) => {
  let value;
  let root;
  const Harness = () => {
    value = useHook();
    return null;
  };
  await renderer.act(async () => {
    root = renderer.create(React.createElement(Harness));
  });
  return {
    get value() {
      return value;
    },
    async unmount() {
      await renderer.act(async () => root.unmount());
    },
  };
};
const mountEdit = async ({ update, permission = true } = {}) => {
  const calls = [];
  const sources = [];
  const navigation = [];
  let pickerCalls = 0;
  const loaded = loadModule(
    "src/features/app/vendor-products/edit/useEditVendorProduct.ts",
    {
      "expo-router": {
        useLocalSearchParams: () => ({ productId: "21" }),
        router: {
          canGoBack: () => true,
          back: () => navigation.push("back"),
          replace: (route) => navigation.push(route),
        },
      },
      "@/src/utils/pickImage": {
        pickImage: async (source, options) => {
          sources.push({ source, options });

          if (source === "gallery" && !permission) {
            throw new Error(
              "Allow photo library access to choose a product image.",
            );
          }

          pickerCalls += 1;

          return {
            uri:
              source === "files" ? "file:///imported.jpg" : "file:///new.jpg",
            base64: "/9j/" + "A".repeat(44),
            contentType: "image/jpeg",
          };
        },
      },
      "@/src/hooks/useAuth": { useAuth: () => auth },
      "@/src/features/app/vendor-products/api": {
        getVendorProduct: async () => ({
          product: { ...product },
          categories: [
            { id: 5, name: "Seafood" },
            { id: 3, name: "Meat" },
          ],
          units: [
            { id: 2, name: "500g" },
            { id: 1, name: "1kg" },
          ],
        }),
        updateVendorProduct: async (input) => {
          calls.push(input);
          return update ? update(input) : { product: { ...product, ...input } };
        },
      },
      "@/src/features/app/vendor-products/formHelpers": helpers,
      "@/src/features/app/vendor-products/imageHelpers": imageHelpers,
      "@/src/utils/getErrorMessage": { getErrorMessage },
    },
  );
  const mounted = await mountHook(loaded.useEditVendorProduct);
  return {
    mounted,
    calls,
    navigation,
    sources,
    get pickerCalls() {
      return pickerCalls;
    },
  };
};

test("unchanged or invalid edits cannot save and changed forms submit once while busy", async () => {
  const pending = deferred();
  const edit = await mountEdit({ update: () => pending.promise });
  assert.equal(edit.mounted.value.canSave, false);
  await renderer.act(async () => {
    edit.mounted.value.handlePriceChange("190.00");
    edit.mounted.value.handleStockChange("07");
  });
  assert.equal(edit.mounted.value.hasChanges, false);
  await renderer.act(async () => edit.mounted.value.handleSave());
  assert.equal(edit.calls.length, 0);
  await renderer.act(async () => edit.mounted.value.handleStockChange("-1"));
  assert.equal(edit.mounted.value.canSave, false);
  await renderer.act(async () => edit.mounted.value.handleStockChange("8"));
  assert.equal(edit.mounted.value.canSave, true);
  let firstSave;
  await renderer.act(async () => {
    firstSave = edit.mounted.value.handleSave();
    void edit.mounted.value.handleSave();
  });
  assert.equal(edit.calls.length, 1);
  assert.equal(edit.mounted.value.canSave, false);
  await renderer.act(async () => {
    pending.resolve({ product: { ...product, stock: 8 } });
    await firstSave;
  });
  assert.deepEqual(edit.navigation, ["back"]);
  assert.equal(edit.mounted.value.hasChanges, false);
  await edit.mounted.unmount();
});

test("photo preview requires approval; cancel or restoring original never uploads", async () => {
  const edit = await mountEdit();
  await renderer.act(async () =>
    edit.mounted.value.handleSelectImageSource("gallery"),
  );
  assert.equal(edit.mounted.value.pendingImage.contentType, "image/jpeg");
  assert.equal(edit.mounted.value.imageUri, "file:///new.jpg");
  assert.equal(edit.mounted.value.canSave, false);
  await renderer.act(async () => edit.mounted.value.handleSave());
  assert.equal(edit.calls.length, 0);
  assert.match(edit.mounted.value.error, /approve or cancel/i);
  await renderer.act(async () => edit.mounted.value.handleCancelImage());
  assert.equal(edit.mounted.value.imageUri, product.imageUrl);
  await renderer.act(async () =>
    edit.mounted.value.handleSelectImageSource("gallery"),
  );
  await renderer.act(async () => edit.mounted.value.handleApproveImage());
  assert.equal(edit.mounted.value.canSave, true);
  await renderer.act(async () => edit.mounted.value.handleRestoreImage());
  assert.equal(edit.mounted.value.canSave, false);
  assert.equal(edit.mounted.value.imageUri, product.imageUrl);
  await edit.mounted.unmount();
});

test("failed saves retain approved image and field edits for a safe retry", async () => {
  let attempts = 0;
  const edit = await mountEdit({
    update: async (input) => {
      attempts += 1;
      if (attempts === 1) throw new Error("Image cleanup unavailable.");
      return { product: { ...product, ...input } };
    },
  });
  await renderer.act(async () =>
    edit.mounted.value.handleSelectImageSource("gallery"),
  );
  await renderer.act(async () => {
    edit.mounted.value.handleApproveImage();
    edit.mounted.value.handleNameChange("Updated tuna");
  });
  await renderer.act(async () => edit.mounted.value.handleSave());
  assert.match(edit.mounted.value.error, /cleanup/i);
  assert.equal(edit.mounted.value.form.name, "Updated tuna");
  assert.equal(edit.mounted.value.approvedImage.contentType, "image/jpeg");
  assert.equal(edit.mounted.value.canSave, true);
  assert.equal(edit.navigation.length, 0);
  await renderer.act(async () => edit.mounted.value.handleSave());
  assert.deepEqual(edit.calls[0], edit.calls[1]);
  assert.deepEqual(edit.navigation, ["back"]);
  await edit.mounted.unmount();
});

test("denied photo permission leaves original image and does not launch picker", async () => {
  const edit = await mountEdit({ permission: false });
  await renderer.act(async () =>
    edit.mounted.value.handleSelectImageSource("gallery"),
  );
  assert.equal(edit.pickerCalls, 0);
  assert.equal(edit.mounted.value.imageUri, product.imageUrl);
  assert.match(edit.mounted.value.error, /allow photo library/i);
  await edit.mounted.unmount();
});

test("edit source chooser opens without selecting and file imports keep preview approval", async () => {
  const edit = await mountEdit({ permission: false });

  await renderer.act(async () => edit.mounted.value.handlePickImage());
  assert.equal(edit.mounted.value.imageSourceOpen, true);
  assert.equal(edit.pickerCalls, 0);
  assert.equal(edit.mounted.value.imageUri, product.imageUrl);

  await renderer.act(async () =>
    edit.mounted.value.handleSelectImageSource("files"),
  );
  assert.equal(edit.mounted.value.imageSourceOpen, false);
  assert.equal(edit.mounted.value.imageUri, "file:///imported.jpg");
  assert.equal(edit.mounted.value.canSave, false);
  assert.equal(edit.sources[0].source, "files");
  assert.deepEqual(JSON.parse(JSON.stringify(edit.sources[0].options)), {
    aspect: [4, 3],
    kind: "product",
  });

  await renderer.act(async () => edit.mounted.value.handleApproveImage());
  await renderer.act(async () => edit.mounted.value.handleSave());
  assert.equal(edit.calls.length, 1);
  assert.equal(edit.calls[0].image.contentType, "image/jpeg");
  await edit.mounted.unmount();
});

test("delete ignores duplicates and closing while busy, then retries incomplete storage cleanup", async () => {
  const pending = deferred();
  let deleteCalls = 0;
  let closeCalls = 0;
  let successCalls = 0;
  const loaded = loadModule(
    "src/features/app/vendor-products/hooks/modals/useDeleteProduct.ts",
    {
      "@/src/features/app/vendor-products/api": {
        deleteVendorProduct: async () => {
          deleteCalls += 1;
          if (deleteCalls === 1) return pending.promise;
          return { deleted: true };
        },
      },
      "@/src/utils/getErrorMessage": { getErrorMessage },
    },
  );
  const modal = await mountHook(() =>
    loaded.useDeleteProduct({
      productId: 21,
      visible: true,
      onClose: () => {
        closeCalls += 1;
      },
      onDeleted: () => {
        successCalls += 1;
      },
    }),
  );
  let confirm;
  await renderer.act(async () => {
    confirm = modal.value.handleConfirm();
    void modal.value.handleConfirm();
    modal.value.handleClose();
  });
  assert.equal(deleteCalls, 1);
  assert.equal(closeCalls, 0);
  await renderer.act(async () => {
    pending.reject(new Error("Storage cleanup incomplete."));
    await confirm;
  });
  assert.equal(modal.value.deleting, false);
  assert.match(modal.value.error, /cleanup incomplete/i);
  assert.equal(successCalls, 0);
  await renderer.act(async () => modal.value.handleConfirm());
  assert.equal(deleteCalls, 2);
  assert.equal(closeCalls, 1);
  assert.equal(successCalls, 1);
  await modal.unmount();
});

test("list availability sends only ID and status and adopts current server inventory", async () => {
  const availabilityCalls = [];
  const latest = { ...product, stock: 2, price: 230, status: "disabled" };
  const loaded = loadModule(
    "src/features/app/vendor-tabs/products/useProducts.ts",
    {
      "expo-router": {
        router: {},
        useFocusEffect: (callback) => React.useEffect(callback, [callback]),
      },
      "@/src/hooks/useAuth": { useAuth: () => auth },
      "@/src/hooks/useVendorOrderCount": {
        useVendorOrderCount: () => ({
          orderCount: 0,
          fetchOrderCount: async () => {},
        }),
      },
      "@/src/hooks/usePullToRefresh": pullToRefresh,
      "@/src/features/app/vendor-products/api": {
        listVendorProducts: async () => ({
          products: [{ ...product }],
          categories: [{ id: 5, name: "Seafood" }],
          hasMore: false,
        }),
        setVendorProductAvailability: async (...argumentsList) => {
          availabilityCalls.push(argumentsList);
          return { product: latest };
        },
      },
      "@/src/utils/getErrorMessage": { getErrorMessage },
    },
  );
  const list = await mountHook(loaded.useProducts);
  assert.equal(list.value.products[0].stock, 7);
  await renderer.act(async () =>
    list.value.toggleAvailability(list.value.products[0]),
  );
  assert.deepEqual(availabilityCalls, [[21, "disabled"]]);
  assert.equal(list.value.products[0].stock, 2);
  assert.equal(list.value.products[0].price, 230);
  await list.unmount();
});

test("pulling to refresh vendor products resets pagination for the selected category", async () => {
  const pendingPage = deferred();
  const pendingRefresh = deferred();
  const requests = [];
  const categoryProduct = { ...product, price: 230 };
  const categories = [{ id: 5, name: "Seafood" }];
  const loaded = loadModule(
    "src/features/app/vendor-tabs/products/useProducts.ts",
    {
      "expo-router": {
        router: {},
        useFocusEffect: (callback) => React.useEffect(callback, [callback]),
      },
      "@/src/hooks/useAuth": { useAuth: () => auth },
      "@/src/hooks/useVendorOrderCount": {
        useVendorOrderCount: () => ({
          orderCount: 0,
          fetchOrderCount: async () => {},
        }),
      },
      "@/src/hooks/usePullToRefresh": pullToRefresh,
      "@/src/features/app/vendor-products/api": {
        listVendorProducts: async ({ category, offset }) => {
          requests.push({ category, offset });
          if (offset > 0) return pendingPage.promise;
          if (requests.length > 2) return pendingRefresh.promise;

          return { products: [product], categories, hasMore: true };
        },
      },
      "@/src/utils/getErrorMessage": { getErrorMessage },
    },
  );
  const list = await mountHook(loaded.useProducts);

  await renderer.act(async () => list.value.handleSelectCategory(5));
  assert.equal(list.value.refreshing, false);
  await renderer.act(async () => list.value.handleLoadMore());
  assert.equal(list.value.loadingMore, true);

  let refresh;
  await renderer.act(async () => {
    refresh = list.value.handleRefresh();
    void list.value.handleRefresh();
  });
  assert.equal(list.value.refreshing, true);
  assert.equal(list.value.loading, false);
  assert.equal(list.value.products[0].price, 190);
  assert.deepEqual(requests, [
    { category: undefined, offset: 0 },
    { category: 5, offset: 0 },
    { category: 5, offset: 1 },
    { category: 5, offset: 0 },
  ]);

  await renderer.act(async () => {
    pendingRefresh.resolve({
      products: [categoryProduct],
      categories,
      hasMore: false,
    });
    await refresh;
    pendingPage.resolve({
      products: [{ ...product, id: 22 }],
      categories,
      hasMore: true,
    });
  });
  assert.equal(list.value.selectedCategory, 5);
  assert.equal(list.value.products.length, 1);
  assert.equal(list.value.products[0].price, 230);
  assert.equal(list.value.refreshing, false);
  assert.equal(list.value.loadingMore, false);
  assert.equal(list.value.hasMore, false);
  await list.unmount();
});

test("category and unit edits validate IDs and submit numeric references while retaining labels", async () => {
  const edit = await mountEdit();
  assert.equal(edit.mounted.value.form.category, 5);
  assert.equal(edit.mounted.value.form.unit, 2);
  assert.equal(edit.mounted.value.categories[0].name, "Seafood");
  assert.match(helpers.formatProductPrice(product), /\/500g$/);

  await renderer.act(async () => {
    edit.mounted.value.handleSelectCategory({ id: 999, name: "Seafood" });
  });
  assert.equal(edit.mounted.value.canSave, false);
  await renderer.act(async () => {
    edit.mounted.value.handleSelectCategory({ id: 3, name: "Meat" });
    edit.mounted.value.handleSelectUnit({ id: 1, name: "1kg" });
  });
  assert.equal(edit.mounted.value.canSave, true);
  await renderer.act(async () => edit.mounted.value.handleSave());
  assert.equal(edit.calls[0].category, 3);
  assert.equal(edit.calls[0].unit, 1);
  await edit.mounted.unmount();
});

test("product details price a portion and route to checkout with product and quantity references", async () => {
  const navigations = [];
  const cartAdditions = [];
  const selections = [];
  const rows = {
    products: {
      ...product,
      description: "Freshly landed tuna.",
      allows_portions: true,
      units: { name: "500g" },
      vendors: {
        id: 3,
        description: "Seafood from Daraga Public Market.",
        vendor_status: "approved",
        markets: { name: "Daraga" },
        users: {
          first_name: "Maria",
          last_name: "Nena",
          profile_image_path: null,
        },
      },
    },
  };
  const supabase = {
    from(table) {
      const query = {};
      query.select = (selection) => {
        selections.push({ table, selection });
        return query;
      };
      query.eq = () => query;
      query.maybeSingle = () => query;
      query.overrideTypes = async () => ({ data: rows[table], error: null });
      return query;
    },
    storage: {
      from: () => ({
        getPublicUrl: () => ({
          data: { publicUrl: "https://image.test/product.jpg" },
        }),
      }),
    },
  };
  const loaded = loadModule("src/features/app/products/useProductDetails.ts", {
    "@/src/config/supabaseClient": { supabase },
    "@/src/features/app/ordering/api": {
      addCartItem: async (...values) => cartAdditions.push(values),
    },
    "@/src/features/app/ordering/pricing": loadModule(
      "src/features/app/ordering/pricing.ts",
    ),
    "@/src/hooks/useAuth": { useAuth: () => auth },
    "@/src/hooks/useCartCount": {
      useCartCount: () => ({ cartCount: 0, fetchCartCount: async () => {} }),
    },
    "@/src/hooks/useSnackbar": {
      useSnackbar: () => ({ showSnackbar: () => {} }),
    },
    "@/src/utils/getInitials": { getInitials: () => "MN" },
    "expo-router": {
      useFocusEffect: (effect) => React.useEffect(effect, [effect]),
      useLocalSearchParams: () => ({ productId: "21" }),
      router: { push: (route) => navigations.push(route) },
    },
    "react-native": { Keyboard: { dismiss: () => {} } },
  });
  const mounted = await mountHook(loaded.useProductDetails);
  assert.equal(mounted.value.product.description, "Freshly landed tuna.");
  assert.equal(
    mounted.value.vendorDescription,
    "Seafood from Daraga Public Market.",
  );
  assert.equal(mounted.value.priceUnit, "500g");
  assert.equal(mounted.value.portionPrice, 190);
  assert.match(selections[0].selection, /units\(name\)/);
  await renderer.act(async () => mounted.value.selectPortion(250));
  await renderer.act(async () => mounted.value.changeQuantity(1));
  assert.equal(mounted.value.portionPrice, 95);
  assert.equal(mounted.value.subtotal, 190);
  await renderer.act(async () => mounted.value.handleAddToCart());
  assert.deepEqual(cartAdditions, [[21, 2, 250]]);
  assert.equal(mounted.value.handleBuyNow, undefined);
  assert.equal(navigations.length, 0);
  await mounted.unmount();
});

test("cart checks combined portion stock and checks out a single vendor in the selected fulfillment mode", async () => {
  const navigations = [];
  const stockProduct = {
    name: "Fresh tuna",
    vendor_id: 3,
    status: "active",
    price: 100,
    stock: 0.6,
    allows_portions: true,
    image_path: null,
    units: { name: "1kg" },
    vendors: { vendor_status: "approved" },
  };
  const rows = [
    {
      id: 1,
      added_at: "2026-12-12T01:00:00Z",
      product_id: 4,
      quantity: 1,
      portion_grams: 500,
      products: stockProduct,
    },
    {
      id: 2,
      added_at: "2026-12-12T02:00:00Z",
      product_id: 4,
      quantity: 1,
      portion_grams: 250,
      products: stockProduct,
    },
    {
      id: 3,
      added_at: "2026-12-12T03:00:00Z",
      product_id: 5,
      quantity: 2,
      portion_grams: 250,
      products: { ...stockProduct, vendor_id: 8 },
    },
  ];
  const pricing = loadModule("src/features/app/ordering/pricing.ts");
  const grouping = loadModule("src/features/app/cart/groupCartItems.ts", {
    "@/src/config/supabaseClient": {},
    "@/src/features/app/ordering/pricing": pricing,
    "@/src/utils/getInitials": { getInitials: () => "MV" },
  });
  const loaded = loadModule("src/features/app/cart/useCart.ts", {
    "@/src/features/app/cart/groupCartItems": grouping,
    "@/src/features/app/cart/readCart": { readCart: async () => rows },
    "@/src/features/app/ordering/api": {},
    "@/src/features/app/ordering/pricing": pricing,
    "@/src/hooks/useAuth": { useAuth: () => auth },
    "@/src/hooks/usePullToRefresh": pullToRefresh,
    "expo-router": {
      useFocusEffect: (effect) => React.useEffect(effect, [effect]),
      router: { push: (route) => navigations.push(route) },
    },
  });
  const mounted = await mountHook(loaded.useCart);
  assert.equal(mounted.value.cartGroups.length, 2);
  assert.equal(
    mounted.value.cartGroups.find((group) => group.vendorId === 3).items.length,
    2,
  );
  assert.equal(mounted.value.selectedGroup, undefined);

  await renderer.act(async () => mounted.value.selectVendor(3));
  assert.equal(mounted.value.canCheckout, false);
  assert.equal(
    mounted.value.cartGroups
      .find((group) => group.vendorId === 3)
      .items.every((item) => item.unavailableReason),
    true,
  );

  await renderer.act(async () => mounted.value.selectVendor(8));
  await renderer.act(async () => mounted.value.setFulfillment("delivery"));
  assert.equal(mounted.value.canCheckout, true);
  assert.equal(mounted.value.subtotal, 50);
  assert.equal(mounted.value.total, 100);
  mounted.value.handleCheckout();
  assert.deepEqual(
    { ...navigations[0].params },
    { vendorId: "8", fulfillment: "delivery" },
  );
  await mounted.unmount();

  const cart = await mountHook(loaded.useCart);
  await renderer.act(async () => cart.value.handleOpenVendorCart(8));
  assert.equal(cart.value.selectedGroup.vendorId, 8);
  assert.equal(navigations[1].pathname, "/(app)/cart/[vendorId]");
  assert.equal(navigations[1].params.vendorId, "8");
  cart.value.handleOpenVendorCart(3);
  assert.equal(navigations.length, 2);
  await cart.unmount();

  const review = await mountHook(() => loaded.useCart(8));
  assert.equal(review.value.selectedGroup.vendorId, 8);
  await renderer.act(async () => review.value.selectVendor(3));
  assert.equal(review.value.selectedGroup.vendorId, 8);
  rows.splice(
    rows.findIndex((row) => row.products.vendor_id === 8),
    1,
  );
  await renderer.act(async () => review.value.fetchCart());
  assert.equal(review.value.cartGroups.length, 1);
  assert.equal(review.value.selectedGroup, undefined);
  assert.equal(review.value.canCheckout, false);
  review.value.handleCheckout();
  assert.equal(navigations.length, 2);
  await review.unmount();

  const invalid = await mountHook(() => loaded.useCart(0));
  assert.equal(invalid.value.selectedGroup, undefined);
  assert.equal(invalid.value.canCheckout, false);
  await invalid.unmount();
});

test("category fallback queries use numeric references and display joined lookup names", async () => {
  const filters = [];
  const rows = {
    categories: {
      id: 5,
      name: "Seafood",
      image_path: "category-images/5/5.png",
    },
    products: [
      {
        ...product,
        categories: { name: "Seafood" },
        units: { name: "500g" },
        vendors: { users: { first_name: "Maria", last_name: "Nena" } },
      },
    ],
    vendors: [],
  };
  const supabase = {
    from(table) {
      const query = {};
      ["select", "gt", "limit", "maybeSingle", "in"].forEach((method) => {
        query[method] = () => query;
      });
      query.eq = (column, value) => {
        filters.push({ table, column, value });
        return query;
      };
      query.then = (resolve, reject) =>
        Promise.resolve({ data: rows[table], error: null }).then(
          resolve,
          reject,
        );
      return query;
    },
    rpc: async () => ({ data: null, error: { message: "rank unavailable" } }),
    storage: {
      from: () => ({
        getPublicUrl: (imagePath) => ({ data: { publicUrl: imagePath } }),
      }),
    },
  };
  const loaded = loadModule(
    "src/features/app/categories/useCategoryDetails.ts",
    {
      "@/src/config/supabaseClient": { supabase },
      "@/src/utils/getInitials": { getInitials: () => "MN" },
      "expo-router": {
        useLocalSearchParams: () => ({ categoryName: "Seafood" }),
        router: {},
      },
    },
  );
  const mounted = await mountHook(loaded.useCategoryDetails);
  const categoryFilters = filters.filter(
    (filter) => filter.table === "products" && filter.column === "category",
  );
  assert.equal(categoryFilters.length, 2);
  assert.equal(
    categoryFilters.every((filter) => filter.value === 5),
    true,
  );
  assert.equal(mounted.value.bannerImage, "category-images/5/5.png");
  assert.equal(mounted.value.topProducts[0].tag, "Seafood");
  assert.equal(mounted.value.topProducts[0].price, "₱ 190.00/500g");
  await mounted.unmount();
});

const mountAdd = async ({ create, unitName = "sack" } = {}) => {
  const writes = [];
  const alerts = [];
  const rows = {
    categories: [{ id: 7, name: "Rice & Grains" }],
    units: [{ id: 9, name: unitName }],
  };
  const supabase = {
    from(table) {
      const query = {};
      ["select", "order", "limit"].forEach((method) => {
        query[method] = () => query;
      });
      query.insert = async (input) => {
        writes.push(input);
        return { error: null };
      };
      query.then = (resolve, reject) =>
        Promise.resolve({ data: rows[table], error: null }).then(
          resolve,
          reject,
        );
      return query;
    },
    storage: { from: () => ({ upload: async () => ({ error: null }) }) },
  };
  const loaded = loadModule(
    "src/features/app/products/useAddProduct.ts",
    {
      "@/src/config/supabaseClient": { supabase },
      "@/src/features/app/vendor-products/api": {
        createVendorProduct: async (input) => {
          writes.push(input);
          return create ? create(input) : { product: { id: 22, ...input } };
        },
      },
      "@/src/features/app/vendor-products/formHelpers": helpers,
      "@/src/features/app/vendor-products/imageHelpers": imageHelpers,
      "@/src/utils/getErrorMessage": { getErrorMessage },
      "@/src/hooks/useAuth": { useAuth: () => ({ vendorData: { id: 3 } }) },
      "expo-router": { router: { canGoBack: () => false } },
      "react-native": {
        Alert: { alert: (...argumentsList) => alerts.push(argumentsList) },
      },
      "@/src/utils/pickImage": {
        pickImage: async (source) => ({
          uri:
            source === "files"
              ? "file:///imported-rice.jpg"
              : "file:///rice.jpg",
          base64: "/9j/" + "A".repeat(44),
          contentType: "image/jpeg",
        }),
      },
    },
    { fetch: async () => ({ arrayBuffer: async () => new ArrayBuffer(1) }) },
  );
  const mounted = await mountHook(loaded.useAddProduct);
  const fillForm = async (stock = "23") =>
    renderer.act(async () => {
      mounted.value.handleSelectCategory(rows.categories[0]);
      mounted.value.handleSelectUnit(rows.units[0]);
      mounted.value.setProductName("Rice");
      mounted.value.setPrice("450");
      mounted.value.setStock(stock);
      mounted.value.handleSelectImage();
      await mounted.value.handleSelectImageSource("gallery");
    });

  return { mounted, writes, alerts, rows, fillForm };
};

test("adding a product submits numeric lookup IDs and the entered stock through the vendor API", async () => {
  const add = await mountAdd();
  assert.equal(add.mounted.value.loadingOptions, false);
  await add.fillForm();
  assert.equal(add.mounted.value.category, "Rice & Grains");
  assert.equal(add.mounted.value.unit, "sack");
  await renderer.act(async () => add.mounted.value.handleSaveProduct());
  assert.equal(add.writes.length, 1);
  assert.equal(add.writes[0].category, 7);
  assert.equal(add.writes[0].unit, 9);
  assert.equal(add.writes[0].stock, 23);
  assert.equal(add.writes[0].image.contentType, "image/jpeg");
  assert.equal(Object.hasOwn(add.writes[0], "vendor_id"), false);
  assert.equal(add.mounted.value.category, "");
  assert.equal(add.mounted.value.unit, "");
  assert.equal(add.mounted.value.stock, "");
  await add.mounted.unmount();
});

test("add-product file source replaces only the selected image and preserves form inputs", async () => {
  const add = await mountAdd();

  await add.fillForm("12");
  await renderer.act(async () => add.mounted.value.handleSelectImage());
  assert.equal(add.mounted.value.imageSourceOpen, true);
  assert.equal(add.mounted.value.selectedImage, "file:///rice.jpg");

  await renderer.act(async () => add.mounted.value.closeImageSource());
  assert.equal(add.mounted.value.imageSourceOpen, false);
  assert.equal(add.mounted.value.selectedImage, "file:///rice.jpg");

  await renderer.act(async () => add.mounted.value.handleSelectImage());
  await renderer.act(async () =>
    add.mounted.value.handleSelectImageSource("files"),
  );
  assert.equal(add.mounted.value.imageSourceOpen, false);
  assert.equal(add.mounted.value.selectedImage, "file:///imported-rice.jpg");
  assert.equal(add.mounted.value.productName, "Rice");
  assert.equal(add.mounted.value.stock, "12");

  await renderer.act(async () => add.mounted.value.handleSaveProduct());
  assert.equal(add.writes.length, 1);
  assert.equal(add.writes[0].image.contentType, "image/jpeg");
  await add.mounted.unmount();
});

test("add-product selectors open without cycling values and select explicit available options", async () => {
  const add = await mountAdd();
  await renderer.act(async () => add.mounted.value.openCategory());
  assert.equal(add.mounted.value.categoryOpen, true);
  assert.equal(add.mounted.value.category, "");
  await renderer.act(async () =>
    add.mounted.value.handleSelectCategory(add.rows.categories[0]),
  );
  assert.equal(add.mounted.value.categoryOpen, false);
  assert.equal(add.mounted.value.category, "Rice & Grains");
  await renderer.act(async () => add.mounted.value.openCategory());
  assert.equal(add.mounted.value.category, "Rice & Grains");
  await renderer.act(async () => add.mounted.value.openUnit());
  assert.equal(add.mounted.value.categoryOpen, false);
  assert.equal(add.mounted.value.unitOpen, true);
  await renderer.act(async () =>
    add.mounted.value.handleSelectUnit(add.rows.units[0]),
  );
  assert.equal(add.mounted.value.unitOpen, false);
  assert.equal(add.mounted.value.unit, "sack");
  await renderer.act(async () =>
    add.mounted.value.handleSelectCategory({ id: 999, name: "Invalid" }),
  );
  assert.equal(add.mounted.value.category, "Rice & Grains");
  await add.mounted.unmount();
});

test("new-product stock rejects empty, negative, decimal, and unsafe values while allowing zero", async () => {
  const add = await mountAdd();
  await add.fillForm("");

  for (const stock of [
    "",
    "-1",
    "1.5",
    "2147483648",
    "9007199254740992",
    "no stock",
  ]) {
    await renderer.act(async () => add.mounted.value.setStock(stock));
    await renderer.act(async () => add.mounted.value.handleSaveProduct());
    assert.equal(add.writes.length, 0);
    assert.equal(add.alerts.at(-1)[0], "Invalid stock");
  }

  await renderer.act(async () => add.mounted.value.setStock("0"));
  await renderer.act(async () => add.mounted.value.handleSaveProduct());
  assert.equal(add.writes.length, 1);
  assert.equal(add.writes[0].stock, 0);
  await add.mounted.unmount();
});

test("vendor forms submit a description and weight portions with fractional stock", async () => {
  const add = await mountAdd({ unitName: "1 kg" });
  await add.fillForm("2.25");
  assert.equal(add.mounted.value.canOfferPortions, true);

  await renderer.act(async () => {
    add.mounted.value.setDescription("  Newly milled rice. ");
    add.mounted.value.setAllowsPortions(true);
  });
  await renderer.act(async () => add.mounted.value.handleSaveProduct());
  assert.equal(add.writes[0].stock, 2.25);
  assert.equal(add.writes[0].description, "Newly milled rice.");
  assert.equal(add.writes[0].allowsPortions, true);
  await add.mounted.unmount();

  const edit = await mountEdit();
  assert.equal(edit.mounted.value.canOfferPortions, true);
  await renderer.act(async () => {
    edit.mounted.value.handleDescriptionChange("Fresh, cleaned tuna");
    edit.mounted.value.handlePortionsChange(true);
  });
  assert.equal(edit.mounted.value.canSave, true);
  await renderer.act(async () => edit.mounted.value.handleSave());
  assert.equal(edit.calls[0].description, "Fresh, cleaned tuna");
  assert.equal(edit.calls[0].allowsPortions, true);
  assert.equal(edit.calls[0].expectedStock, 7);
  await edit.mounted.unmount();
});

test("new-product save blocks duplicate submissions and retains the form after failure for retry", async () => {
  const pending = deferred();
  let attempts = 0;
  const add = await mountAdd({
    create: async (input) => {
      attempts += 1;
      return attempts === 1
        ? pending.promise
        : { product: { id: 22, ...input } };
    },
  });
  await add.fillForm("17");
  let firstSave;
  await renderer.act(async () => {
    firstSave = add.mounted.value.handleSaveProduct();
    void add.mounted.value.handleSaveProduct();
  });
  assert.equal(add.writes.length, 1);
  assert.equal(add.mounted.value.isSaving, true);
  await renderer.act(async () => {
    pending.reject(new Error("Storage temporarily unavailable."));
    await firstSave;
  });
  assert.equal(add.mounted.value.isSaving, false);
  assert.equal(add.mounted.value.productName, "Rice");
  assert.equal(add.mounted.value.stock, "17");
  assert.equal(add.mounted.value.selectedImage, "file:///rice.jpg");
  assert.match(add.alerts.at(-1)[1], /temporarily unavailable/);
  await renderer.act(async () => add.mounted.value.handleSaveProduct());
  assert.equal(add.writes.length, 2);
  assert.deepEqual(add.writes[0], add.writes[1]);
  assert.equal(add.mounted.value.productName, "");
  await add.mounted.unmount();
});

test("new-product price matches server decimal precision and maximum before submitting", async () => {
  const add = await mountAdd();
  await add.fillForm();

  for (const price of ["Infinity", "0", "-1", "0.001", "100000000", "10.999"]) {
    await renderer.act(async () => add.mounted.value.setPrice(price));
    await renderer.act(async () => add.mounted.value.handleSaveProduct());
    assert.equal(add.writes.length, 0);
    assert.equal(add.alerts.at(-1)[0], "Invalid price");
  }

  await renderer.act(async () => {
    add.mounted.value.setPrice("99999999.99");
    add.mounted.value.setStock("2147483647");
  });
  await renderer.act(async () => add.mounted.value.handleSaveProduct());
  assert.equal(add.writes.length, 1);
  assert.equal(add.writes[0].price, 99999999.99);
  assert.equal(add.writes[0].stock, 2147483647);
  await add.mounted.unmount();
});
