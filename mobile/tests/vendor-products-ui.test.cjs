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

const loadModule = (relativePath, mocks = {}) => {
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
const product = {
  id: 21,
  vendor_id: 3,
  name: "Fresh tuna",
  category: "Seafood",
  price: 190,
  unit: "500g",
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
      "expo-image-picker": {
        requestMediaLibraryPermissionsAsync: async () => ({
          granted: permission,
        }),
        launchImageLibraryAsync: async () => {
          pickerCalls += 1;
          return {
            canceled: false,
            assets: [
              {
                uri: "file:///new.jpg",
                base64: "/9j/" + "A".repeat(44),
                mimeType: "image/png",
              },
            ],
          };
        },
      },
      "@/src/hooks/useAuth": { useAuth: () => auth },
      "@/src/features/app/vendor-products/api": {
        getVendorProduct: async () => ({
          product: { ...product },
          categories: ["Seafood", "Meat"],
          units: ["500g", "1kg"],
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
  await renderer.act(async () => edit.mounted.value.handlePickImage());
  assert.equal(edit.mounted.value.pendingImage.contentType, "image/jpeg");
  assert.equal(edit.mounted.value.imageUri, "file:///new.jpg");
  assert.equal(edit.mounted.value.canSave, false);
  await renderer.act(async () => edit.mounted.value.handleSave());
  assert.equal(edit.calls.length, 0);
  assert.match(edit.mounted.value.error, /approve or cancel/i);
  await renderer.act(async () => edit.mounted.value.handleCancelImage());
  assert.equal(edit.mounted.value.imageUri, product.imageUrl);
  await renderer.act(async () => edit.mounted.value.handlePickImage());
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
  await renderer.act(async () => edit.mounted.value.handlePickImage());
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
  await renderer.act(async () => edit.mounted.value.handlePickImage());
  assert.equal(edit.pickerCalls, 0);
  assert.equal(edit.mounted.value.imageUri, product.imageUrl);
  assert.match(edit.mounted.value.error, /allow photo library/i);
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
      "@/src/features/app/vendor-products/api": {
        listVendorProducts: async () => ({
          products: [{ ...product }],
          categories: ["Seafood"],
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
