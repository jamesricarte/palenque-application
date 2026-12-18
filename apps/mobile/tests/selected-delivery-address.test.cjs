const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const ts = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const compile = (relativePath) =>
  ts.transpileModule(
    fs.readFileSync(path.join(__dirname, "..", relativePath), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.React,
        esModuleInterop: true,
      },
    },
  ).outputText;

const createSelection = async (initialAddresses) => {
  const stored = new Map();
  let activeUserId = "buyer-a";
  let addresses = initialAddresses;
  let selection;
  let root;

  const storage = {
    getItemAsync: async (key) => stored.get(key) ?? null,
    setItemAsync: async (key, value) => {
      stored.set(key, value);
    },
    deleteItemAsync: async (key) => {
      stored.delete(key);
    },
  };

  const storageModule = { exports: {} };

  vm.runInNewContext(
    compile("src/features/app/addresses/selectedAddressStorage.ts"),
    {
      module: storageModule,
      exports: storageModule.exports,
      require: (name) =>
        name === "react-native" ? { Platform: { OS: "android" } } : storage,
    },
  );

  const query = () => {
    const filters = [];
    const orders = [];
    const builder = {
      select: () => builder,
      eq: (field, value) => {
        filters.push([field, value]);
        return builder;
      },
      order: (field, options) => {
        orders.push([field, options.ascending]);
        return builder;
      },
      limit: () => builder,
      maybeSingle: async () => {
        const matching = addresses
          .filter((address) =>
            filters.every(([field, value]) => address[field] === value),
          )
          .sort((first, second) => {
            for (const [field, ascending] of orders) {
              const comparison = String(first[field]).localeCompare(
                String(second[field]),
              );

              if (comparison) return ascending ? comparison : -comparison;
            }

            return 0;
          });

        return { data: matching[0] ?? null, error: null };
      },
    };

    return builder;
  };

  const providerModule = { exports: {} };
  const dependencies = {
    react: React,
    "@/src/config/supabaseClient": {
      supabase: { from: () => query() },
    },
    "@/src/features/app/checkout/address": {
      checkoutAddressColumns: "id, barangay, city, province, is_default",
    },
    "@/src/features/app/addresses/selectedAddressStorage":
      storageModule.exports,
    "@/src/hooks/useAuth": {
      useAuth: () => ({
        session: activeUserId ? { user: { id: activeUserId } } : null,
      }),
    },
  };

  vm.runInNewContext(
    compile("src/providers/SelectedDeliveryAddressProvider.tsx"),
    {
      module: providerModule,
      exports: providerModule.exports,
      require: (name) => dependencies[name],
    },
  );

  function Probe() {
    selection = React.useContext(
      providerModule.exports.SelectedDeliveryAddressContext,
    );
    return null;
  }

  const render = () =>
    React.createElement(
      providerModule.exports.SelectedDeliveryAddressProvider,
      null,
      React.createElement(Probe),
    );

  await renderer.act(async () => {
    root = renderer.create(render());
  });

  return {
    get current() {
      return selection;
    },
    stored,
    setAddresses: (next) => {
      addresses = next;
    },
    setUser: async (userId) => {
      activeUserId = userId;

      await renderer.act(async () => root.update(render()));
    },
    select: async (address) => {
      await renderer.act(async () => selection.selectAddress(address));
    },
    refresh: async () => {
      await renderer.act(async () => selection.refreshAddress());
    },
    close: () => renderer.act(() => root.unmount()),
  };
};

const address = (id, ownerId, isDefault, createdAt) => ({
  id,
  owner_type: "user",
  owner_id: ownerId,
  is_default: isDefault,
  created_at: createdAt,
  barangay: `Barangay ${id}`,
  city: "Quezon City",
  province: "Metro Manila",
});

test("default, earliest, and explicit choices are account scoped across sign-out", async (context) => {
  const defaultAddress = address(3, "buyer-a", true, "2026-02-01");
  const firstAddress = address(1, "buyer-a", false, "2026-01-01");
  const otherAddress = address(7, "buyer-b", false, "2026-03-01");
  const app = await createSelection([
    firstAddress,
    defaultAddress,
    otherAddress,
  ]);
  context.after(app.close);

  assert.equal(app.current.selectedAddressId, 3);

  await app.select(firstAddress);
  assert.equal(app.current.selectedAddressId, 1);

  await app.setUser(null);
  assert.equal(app.current.selectedAddressId, null);
  assert.equal(app.stored.get("selected-delivery-address-buyer-a"), "1");

  await app.setUser("buyer-b");
  assert.equal(app.current.selectedAddressId, 7);

  await app.setUser("buyer-a");
  assert.equal(app.current.selectedAddressId, 1);

  app.setAddresses([defaultAddress, otherAddress]);
  await app.refresh();
  assert.equal(app.current.selectedAddressId, 3);
  assert.equal(app.stored.has("selected-delivery-address-buyer-a"), false);
});
