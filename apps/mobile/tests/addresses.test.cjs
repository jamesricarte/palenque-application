const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const ts = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const loadHook = (filename, mocks) => {
  const source = ts.transpileModule(
    fs.readFileSync(
      path.join(__dirname, "../src/features/app/addresses", filename),
      "utf8",
    ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const module = { exports: {} };

  vm.runInNewContext(source, {
    module,
    exports: module.exports,
    require: (name) => (name === "react" ? React : mocks[name]),
  });

  return module.exports;
};

const mountHook = async (hook) => {
  let value;
  let root;

  function Probe() {
    value = hook();
    return null;
  }

  await renderer.act(async () => {
    root = renderer.create(React.createElement(Probe));
  });

  return {
    get current() {
      return value;
    },
    close: () => renderer.act(() => root.unmount()),
  };
};

test("address management paginates owned addresses and refreshes edits on focus", async (context) => {
  let rows = Array.from({ length: 13 }, (_, index) => ({ id: index + 1 }));
  let requestedLimit;
  let focusEffect;
  let cleanup;
  const filters = [];
  const routes = [];
  const query = {
    select: () => query,
    eq: (column, value) => {
      filters.push([column, value]);
      return query;
    },
    order: () => query,
    limit: (value) => {
      requestedLimit = value;
      return query;
    },
    overrideTypes: async () => ({
      data: rows.slice(0, requestedLimit),
      error: null,
    }),
  };
  const hooks = loadHook("useAddresses.ts", {
    "@/src/config/supabaseClient": { supabase: { from: () => query } },
    "@/src/features/app/checkout/address": { checkoutAddressColumns: "id" },
    "@/src/hooks/useAuth": {
      useAuth: () => ({ isLoading: false, session: { user: { id: "buyer" } } }),
    },
    "expo-router": {
      router: { push: (route) => routes.push(route) },
      useFocusEffect: (effect) =>
        React.useEffect(() => {
          focusEffect = effect;
          cleanup = effect();
          return () => cleanup?.();
        }, [effect]),
    },
  });
  const app = await mountHook(hooks.useAddresses);
  context.after(app.close);

  assert.equal(app.current.addresses.length, 10);
  assert.equal(app.current.hasMore, true);
  assert.deepEqual(filters.slice(0, 2), [
    ["owner_type", "user"],
    ["owner_id", "buyer"],
  ]);

  await renderer.act(async () => app.current.loadMore());
  assert.equal(app.current.addresses.length, 13);
  assert.equal(app.current.hasMore, false);

  rows = [{ id: 8, street_address: "Edited street" }];
  await renderer.act(async () => {
    cleanup?.();
    cleanup = focusEffect();
  });
  assert.equal(app.current.addresses.length, 1);
  assert.equal(app.current.addresses[0].street_address, "Edited street");

  await renderer.act(() => app.current.handleEdit(8));
  assert.equal(routes[0].pathname, "/(app)/addresses/edit/[addressId]");
  assert.equal(routes[0].params.addressId, "8");
});

test("address deletion restricts ownership and blocks duplicate requests", async (context) => {
  const filters = [];
  const deleted = [];
  let finishDelete;
  let requests = 0;
  const response = new Promise((resolve) => {
    finishDelete = resolve;
  });
  const query = {
    delete: () => {
      requests += 1;
      return query;
    },
    eq: (column, value) => {
      filters.push([column, value]);
      return column === "owner_type" ? response : query;
    },
  };
  const hooks = loadHook("hooks/modals/useDeleteAddress.ts", {
    "@/src/config/supabaseClient": { supabase: { from: () => query } },
  });
  const app = await mountHook(() =>
    hooks.useDeleteAddress(8, "buyer", (addressId) => deleted.push(addressId)),
  );
  context.after(app.close);

  let firstAttempt;
  await renderer.act(() => {
    firstAttempt = app.current.confirm();
    void app.current.confirm();
  });
  assert.equal(requests, 1);
  assert.equal(app.current.deleting, true);
  assert.deepEqual(filters, [
    ["id", 8],
    ["owner_id", "buyer"],
    ["owner_type", "user"],
  ]);

  await renderer.act(async () => {
    finishDelete({ error: null });
    await firstAttempt;
  });
  assert.deepEqual(deleted, [8]);
});
