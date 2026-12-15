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

const load = (relativePath, mocks = {}) => {
  const loadedModule = { exports: {} };
  const filename = path.join(projectRoot, relativePath);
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
      console,
      require: (name) =>
        Object.hasOwn(mocks, name)
          ? mocks[name]
          : require(require.resolve(name, { paths: [projectRoot] })),
    },
    { filename },
  );

  return loadedModule.exports;
};
const location = load("src/features/app/consumer-tabs/home/locationUtils.ts");
const refresh = load("src/hooks/usePullToRefresh.ts", { react: React });

const mount = async ({
  params = { latitude: "13", longitude: "123" },
  count = 105,
  fail = false,
} = {}) => {
  let current;
  let root;
  let failure = fail;
  let addressRequests = 0;
  const requests = [];
  const navigation = [];
  const messages = [];
  const rows = Array.from({ length: count }, (unused, index) => ({
    id: index + 1,
    name: `Market ${index + 1}`,
    location_name: "Albay",
    coordinates: { latitude: 13 + (count - index) / 1000, longitude: 123 },
    image_path: null,
    vendors: [
      { id: 1, vendor_status: "approved" },
      { id: 2, vendor_status: "pending" },
    ],
  }));
  const supabase = {
    from(table) {
      const query = {
        select() {
          return query;
        },
        eq() {
          return query;
        },
        limit() {
          return query;
        },
        order() {
          return query;
        },
        async maybeSingle() {
          addressRequests += 1;
          return { data: { coordinates: { latitude: 13, longitude: 123 } } };
        },
        range(first, last) {
          requests.push([first, last]);
          return {
            async overrideTypes() {
              return failure
                ? { data: null, error: new Error("offline") }
                : { data: rows.slice(first, last + 1), error: null };
            },
          };
        },
      };
      return query;
    },
  };
  const auth = { session: { user: { id: "buyer" } } };
  const snackbar = { showSnackbar: (message) => messages.push(message) };
  const hook = load("src/features/app/public-markets/usePublicMarkets.ts", {
    react: React,
    "expo-router": {
      useLocalSearchParams: () => params,
      router: {
        push: (route) => navigation.push(route),
        canGoBack: () => true,
        back: () => navigation.push("back"),
      },
    },
    "@/src/config/supabaseClient": { supabase },
    "@/src/features/app/consumer-tabs/home/locationUtils": location,
    "@/src/hooks/useAuth": { useAuth: () => auth },
    "@/src/hooks/useSnackbar": { useSnackbar: () => snackbar },
    "@/src/hooks/usePullToRefresh": refresh,
  });
  const Probe = () => {
    current = hook.usePublicMarkets();
    return null;
  };

  await renderer.act(async () => {
    root = renderer.create(React.createElement(Probe));
  });

  return {
    get current() {
      return current;
    },
    get addressRequests() {
      return addressRequests;
    },
    requests,
    navigation,
    messages,
    setFailure: (value) => {
      failure = value;
    },
    close: async () => renderer.act(async () => root.unmount()),
  };
};

test("all market pages are ranked by the home coordinates before incremental display", async () => {
  const view = await mount();

  assert.deepEqual(view.requests, [
    [0, 99],
    [100, 199],
  ]);
  assert.equal(view.addressRequests, 0);
  assert.equal(view.current.markets.length, 12);
  assert.equal(view.current.markets[0].id, "105");
  assert.equal(view.current.markets[0].vendorCount, 1);
  await renderer.act(async () => view.current.handleLoadMore());
  assert.equal(view.current.markets.length, 24);
  view.current.handleOpenMarket("105");
  assert.equal(view.navigation[0].params.marketId, "105");
  view.current.handleBack();
  assert.equal(view.navigation[1], "back");
  await view.close();
});

test("standalone entry uses the saved default address and failed refresh retains markets", async () => {
  const view = await mount({ params: {}, count: 3 });

  assert.equal(view.addressRequests, 1);
  assert.equal(view.current.markets[0].id, "3");
  view.setFailure(true);
  await renderer.act(async () => view.current.handleRefresh());
  assert.equal(view.current.markets.length, 3);
  assert.equal(view.current.loading, false);
  assert.equal(view.current.error, false);
  assert.equal(view.messages.length, 1);
  await view.close();
});

test("initial failure is retryable and an empty result completes loading", async () => {
  const view = await mount({ fail: true, count: 0 });

  assert.equal(view.current.error, true);
  assert.equal(view.current.loading, false);
  view.setFailure(false);
  await renderer.act(async () => view.current.handleRetry());
  assert.equal(view.current.error, false);
  assert.equal(view.current.loading, false);
  assert.equal(view.current.markets.length, 0);
  await view.close();
});
