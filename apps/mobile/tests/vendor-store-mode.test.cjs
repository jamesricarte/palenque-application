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

const loadTypeScript = (relativePath, mocks = {}) => {
  const filename = path.join(projectRoot, relativePath);
  const loadedModule = { exports: {} };
  const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
      jsx: typescript.JsxEmit.ReactJSX,
    },
  }).outputText;

  vm.runInNewContext(
    source,
    {
      module: loadedModule,
      exports: loadedModule.exports,
      console,
      require(moduleName) {
        if (Object.hasOwn(mocks, moduleName)) return mocks[moduleName];

        return require(require.resolve(moduleName, { paths: [projectRoot] }));
      },
    },
    { filename },
  );

  return loadedModule.exports;
};

const modeHelpers = loadTypeScript("src/utils/switchAccountMode.ts");
const getInitials = (firstName, lastName) =>
  `${firstName[0] ?? ""}${lastName[0] ?? ""}`;
const deferred = () => {
  let resolve;
  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
};
const makeAuth = () => ({
  session: { user: { id: "owner-7" }, access_token: "unchanged-session" },
  user: {
    first_name: "Maria",
    last_name: "Nena",
    profile_image_url: "https://example.test/maria.png",
  },
  vendorData: { id: "7", vendor_status: "approved", market_id: 2 },
  isLoading: false,
  setVendorData() {},
});

const makeSupabase = ({
  vendorResponse,
  products = [],
  countError = false,
} = {}) => {
  const queries = [];
  const defaultVendor = {
    id: 7,
    description: "Fresh seafood every morning.",
    vendor_status: "approved",
    market_id: 2,
    markets: { name: "Legazpi City" },
  };
  const client = {
    from(table) {
      const query = { table, filters: [], options: null };
      const builder = {
        select(columns, options) {
          query.columns = columns;
          query.options = options;
          return builder;
        },
        eq(column, value) {
          query.filters.push({ operation: "eq", column, value });
          return builder;
        },
        neq(column, value) {
          query.filters.push({ operation: "neq", column, value });
          return builder;
        },
        maybeSingle() {
          return Promise.resolve(
            vendorResponse ?? { data: defaultVendor, error: null },
          );
        },
        then(resolve, reject) {
          const matchingProducts = products.filter((product) =>
            query.filters.every((filter) =>
              filter.operation === "eq"
                ? String(product[filter.column]) === String(filter.value)
                : String(product[filter.column]) !== String(filter.value),
            ),
          );
          return Promise.resolve({
            data: null,
            count: matchingProducts.length,
            error: countError ? { message: "Network unavailable" } : null,
          }).then(resolve, reject);
        },
      };
      queries.push(query);
      return builder;
    },
  };

  return { client, queries };
};

const mountStore = async (options = {}) => {
  const auth = options.auth ?? makeAuth();
  const database = makeSupabase(options);
  const events = [];
  const navigation = {
    getState: () => ({
      key: "navigator:root-0",
      routeKeySeq: 1,
      routeNames: ["(consumer-tabs)", "(vendor-tabs)"],
      stale: false,
      index: 0,
      routes: [{ name: "(vendor-tabs)" }],
    }),
    reset: (state) => events.push({ reset: state }),
  };
  auth.setVendorData = (value) => events.push({ vendorData: value });
  let store;
  let root;
  const loadingStates = [];
  const storeModule = loadTypeScript(
    "src/features/app/vendor-tabs/store/useStore.ts",
    {
      react: React,
      "expo-router": {
        useNavigation: (parent) => {
          assert.equal(parent, "/(app)");
          return navigation;
        },
        useFocusEffect: (callback) => React.useEffect(callback, [callback]),
        router: {
          navigate: (destination) => events.push({ navigate: destination }),
          push: (destination) => events.push({ push: destination }),
        },
      },
      "@/src/config/supabaseClient": { supabase: database.client },
      "@/src/hooks/useAuth": { useAuth: () => auth },
      "@/src/hooks/useVendorOrderCount": {
        useVendorOrderCount: () => ({
          orderCount: 0,
          fetchOrderCount: async () => {},
        }),
      },
      "@palenque/shared-utils": { getInitials },
      "@/src/utils/switchAccountMode": modeHelpers,
    },
  );
  function Harness() {
    store = storeModule.useStore();
    loadingStates.push(store.loading);
    return null;
  }
  await renderer.act(async () => {
    root = renderer.create(React.createElement(Harness));
  });

  return { auth, database, events, getStore: () => store, root, loadingStates };
};

test("Expo resolves vendor routes in the app stack and preserves existing deep links", () => {
  const { getRoutes } = require("expo-router/build/getRoutes");
  const {
    getReactNavigationConfig,
  } = require("expo-router/build/getReactNavigationConfig");
  const { getStateFromPath } = require("expo-router/build/fork/getStateFromPath");
  const makeContext =
    require("expo-router/build/testing-library/require-context-ponyfill").default;
  const files = makeContext(path.join(projectRoot, "app"));
  const context = Object.assign(() => ({ default: () => null }), {
    keys: files.keys,
  });
  const routeTree = getRoutes(context, { skipGenerated: true });
  const config = getReactNavigationConfig(routeTree);
  const vendorGroup = "(vendor-screens)";
  const vendorTabs = "(vendor-tabs)";
  const cases = [
    ["/(app)/(vendor-tabs)/home", vendorTabs, "home/index"],
    ["/(app)/(vendor-tabs)/products", vendorTabs, "products/index"],
    ["/store", vendorTabs, "store/index"],
    ["/orders/vendor-orders", `${vendorGroup}/orders/vendor-orders`],
    [
      "/orders/vendor-details?id=27",
      `${vendorGroup}/orders/vendor-details`,
      undefined,
      { id: "27" },
    ],
    ["/products/add-products", `${vendorGroup}/products/add-products`],
    [
      "/vendor-products/42",
      `${vendorGroup}/vendor-products/[productId]`,
      undefined,
      { productId: "42" },
    ],
    [
      "/vendor-products/edit/42",
      `${vendorGroup}/vendor-products/edit/[productId]`,
      undefined,
      { productId: "42" },
    ],
    ["/home", "(consumer-tabs)", "home/index"],
    ["/products/42", "products/[productId]", undefined, { productId: "42" }],
    [
      "/vendor-application/vendor-application",
      "vendor-application/vendor-application",
    ],
  ];

  for (const [href, stackName, tabName, params] of cases) {
    const state = getStateFromPath(href, config);
    const appRoute = state?.routes.at(-1);
    const stackRoute = appRoute?.state?.routes.at(-1);
    assert.equal(appRoute?.name, "(app)", href);
    assert.equal(stackRoute?.name, stackName, href);
    assert.equal(stackRoute.state?.routes.at(-1)?.name, tabName, href);
    if (params) assert.deepEqual(stackRoute.params, params, href);
  }
});

test("switching modes resets the actual Expo app stack and cannot return to vendor history", () => {
  const {
    StackRouter,
  } = require("expo-router/build/react-navigation/routers/StackRouter");
  const CommonActions = require("expo-router/build/react-navigation/routers/CommonActions");
  const router = StackRouter({ initialRouteName: "(consumer-tabs)" });
  const routeNames = ["(consumer-tabs)", "(vendor-tabs)", "products/details"];
  const options = { routeNames, routeGetIdList: {} };
  let state = {
    key: "navigator:root-0",
    type: "stack",
    stale: false,
    index: 2,
    routeNames,
    routeKeySeq: 3,
    routes: [
      {
        key: "(consumer-tabs):0-0",
        name: "(consumer-tabs)",
        state: { routes: [{ name: "profile/index" }] },
      },
      {
        key: "(vendor-tabs):0-1",
        name: "(vendor-tabs)",
        state: {
          routes: [{ name: "products/index" }, { name: "store/index" }],
        },
      },
      { key: "products/details:0-2", name: "products/details" },
    ],
    history: [{ type: "route", key: "(vendor-tabs):0-1" }],
    preloadedRoutes: [{ name: "(vendor-tabs)" }],
    preloadedRouteKeys: ["(vendor-tabs):0-1"],
  };
  const previousKeys = state.routes.map((route) => route.key);
  const navigation = {
    getState: () => state,
    reset: (newState) => {
      const result = router.getStateForAction(
        state,
        CommonActions.reset(newState),
        options,
      );
      assert.notEqual(result, "UNHANDLED");
      state = result.state;
    },
  };

  assert.equal(modeHelpers.switchAccountMode(navigation, "consumer"), true);
  assert.equal(state.routes.length, 1);
  assert.equal(state.routes[0].name, "(consumer-tabs)");
  assert.equal(state.routes[0].state, undefined);
  assert.equal(previousKeys.includes(state.routes[0].key), false);
  assert.equal(state.history, undefined);
  assert.equal(state.preloadedRoutes, undefined);
  assert.equal(state.preloadedRouteKeys, undefined);
  assert.equal(
    router.getStateForAction(state, CommonActions.goBack(), options),
    "UNHANDLED",
  );

  const consumerKey = state.routes[0].key;
  assert.equal(modeHelpers.switchAccountMode(navigation, "vendor"), true);
  assert.equal(state.routes.length, 1);
  assert.equal(state.routes[0].name, "(vendor-tabs)");
  assert.equal(state.routes[0].state, undefined);
  assert.notEqual(state.routes[0].key, consumerKey);
  assert.equal(state.routeKeySeq, 5);
});

test("store uses exact vendor-scoped counts, excluding deleted products and preserving initial-only loading", async () => {
  const mounted = await mountStore({
    products: [
      { id: 1, vendor_id: 7, status: "active" },
      { id: 2, vendor_id: 7, status: "inactive" },
      { id: 3, vendor_id: 7, status: "deleted" },
      { id: 4, vendor_id: 9, status: "active" },
    ],
  });
  const store = mounted.getStore();
  assert.equal(store.loading, false);
  assert.equal(store.name, "Maria Nena");
  assert.equal(store.imageUrl, "https://example.test/maria.png");
  assert.equal(store.details.marketName, "Legazpi City Public Market");
  assert.equal(store.details.description, "Fresh seafood every morning.");
  assert.equal(store.details.totalProducts, 2);
  assert.equal(store.details.activeProducts, 1);
  assert.equal(
    mounted.database.queries
      .filter((query) => query.table === "products")
      .every(
        (query) =>
          query.options.count === "exact" &&
          query.options.head === true &&
          query.filters.some(
            (filter) => filter.column === "vendor_id" && filter.value === 7,
          ),
      ),
    true,
  );
  const completedIndex = mounted.loadingStates.indexOf(false);
  await renderer.act(async () => {
    mounted.getStore().retry();
  });
  assert.equal(
    mounted.loadingStates
      .slice(completedIndex)
      .every((loading) => loading === false),
    true,
  );
  await renderer.act(async () => {
    mounted.root.unmount();
  });
});

test("store never invents counts on request errors and mode switching keeps the session intact", async () => {
  const mounted = await mountStore({ countError: true });
  assert.equal(mounted.getStore().details, null);
  assert.match(mounted.getStore().error, /couldn't be loaded/);
  const originalSession = mounted.auth.session;
  await renderer.act(async () => {
    mounted.getStore().handleSwitchToConsumer();
  });
  assert.equal(mounted.events.length, 2);
  assert.equal(mounted.events[0].reset.routes[0].name, "(consumer-tabs)");
  assert.equal(mounted.events[1].vendorData, null);
  assert.equal(mounted.auth.session, originalSession);
  await renderer.act(async () => {
    mounted.root.unmount();
  });
});

test("an empty store shows real zero counts", async () => {
  const mounted = await mountStore();
  assert.equal(mounted.getStore().details.totalProducts, 0);
  assert.equal(mounted.getStore().details.activeProducts, 0);
  await renderer.act(async () => {
    mounted.root.unmount();
  });
});

test("unmounting store cancels pending results", async () => {
  const response = deferred();
  const mounted = await mountStore({ vendorResponse: response.promise });
  assert.equal(mounted.getStore().loading, true);
  await renderer.act(async () => {
    mounted.root.unmount();
  });
  await renderer.act(async () => {
    response.resolve({
      data: {
        description: "Late",
        vendor_status: "approved",
        markets: { name: "Legazpi" },
      },
      error: null,
    });
  });
  assert.equal(mounted.getStore().details, null);
  assert.equal(mounted.events.length, 0);
});

test("vendor guard requires role and approval, then exits only on request", async () => {
  const pendingResponse = deferred();
  const auth = { ...makeAuth(), vendorData: null, roles: ["consumer", "vendor"] };
  const events = [];
  let vendorResponse = pendingResponse.promise;
  let storeChecks = 0;
  const database = {
    from: () => ({
      select() {
        return this;
      },
      eq() {
        return this;
      },
      maybeSingle() {
        storeChecks += 1;
        return vendorResponse;
      },
    }),
  };
  auth.setVendorData = (value) => events.push({ vendorData: value });
  const vendorAccess = loadTypeScript(
    "src/features/app/vendor-tabs/useVendorAccess.ts",
    {
      react: React,
      "@/src/config/supabaseClient": { supabase: database },
      "@/src/hooks/useAuth": { useAuth: () => auth },
    },
  );
  const navigation = {
    getState: () => ({
      key: "navigator:root-0",
      routeKeySeq: 1,
      routeNames: ["(consumer-tabs)", "(vendor-tabs)"],
      stale: false,
      index: 0,
      routes: [{ name: "(vendor-tabs)" }],
    }),
    reset: (state) => events.push({ reset: state }),
  };
  const guardModule = loadTypeScript(
    "src/features/app/vendor-tabs/useVendorTabs.ts",
    {
      react: React,
      "expo-router": {
        useNavigation: () => navigation,
      },
      "@/src/features/app/vendor-tabs/useVendorAccess": vendorAccess,
      "@/src/features/app/vendor-tabs/useVendorApprovalSnackbar": {
        useVendorApprovalSnackbar() {},
      },
      "@/src/hooks/useAuth": { useAuth: () => auth },
      "@/src/utils/switchAccountMode": modeHelpers,
    },
  );
  let guard;
  function Harness() {
    guard = guardModule.useVendorTabs();
    return null;
  }
  let root;
  await renderer.act(async () => {
    root = renderer.create(React.createElement(Harness));
  });
  await renderer.act(async () => {
    root.unmount();
  });
  await renderer.act(async () => {
    pendingResponse.resolve({
      data: { id: 7, vendor_status: "approved", market_id: 2 },
      error: null,
    });
  });
  assert.equal(events.length, 0);

  vendorResponse = Promise.resolve({ data: null, error: null });
  await renderer.act(async () => {
    root = renderer.create(React.createElement(Harness));
  });
  assert.equal(guard.hasAccess, false);
  assert.equal(guard.loading, false);
  assert.equal(events.length, 0);
  await renderer.act(async () => {
    guard.handleSwitchToConsumer();
  });
  assert.equal(events[0].reset.routes[0].name, "(consumer-tabs)");
  assert.equal(events[1].vendorData, null);
  assert.equal(auth.session.access_token, "unchanged-session");
  await renderer.act(async () => {
    root.unmount();
  });

  auth.roles = ["consumer"];
  vendorResponse = Promise.resolve({
    data: { id: 7, vendor_status: "approved", market_id: 2 },
    error: null,
  });
  await renderer.act(async () => {
    root = renderer.create(React.createElement(Harness));
  });
  assert.equal(guard.hasAccess, false);
  assert.equal(guard.loading, false);
  assert.equal(storeChecks, 2);
  await renderer.act(async () => {
    root.unmount();
  });
});

test("vendor screens reuse verified access and show their own loading UI on direct entry", async () => {
  const pendingStore = deferred();
  const refreshRoles = test.mock.fn(async () => ["vendor"]);
  const auth = {
    ...makeAuth(),
    roles: ["vendor"],
    vendorData: null,
    refreshRoles,
    setVendorData: (store, accountId) => {
      assert.equal(accountId, auth.session.user.id);
      auth.vendorData = store;
    },
  };
  const authModule = { useAuth: () => auth };
  const phoneAuth = { hasCompleteProfile: () => true };
  const loadingModule = {
    AuthScreenLoading: () => React.createElement("AccessLoading"),
  };
  const approvedStore = makeSupabase({ vendorResponse: pendingStore.promise });
  let segments = ["(app)", "(vendor-tabs)", "home"];
  let activeScreen = () => React.createElement("VendorHome");
  let stackMounts = 0;

  function Stack() {
    React.useEffect(() => {
      stackMounts += 1;
    }, []);

    return React.createElement(activeScreen);
  }
  Stack.Screen = () => null;

  const router = {
    Stack,
    useRouter: () => ({}),
    useSegments: () => segments,
  };
  const appAccess = loadTypeScript("src/features/app/useAppAccess.ts", {
    "expo-router": router,
    "@/src/features/auth/phoneAuth": phoneAuth,
    "@/src/hooks/useAuth": authModule,
  });
  const { default: AppLayout } = loadTypeScript("app/(app)/_layout.tsx", {
    "expo-router": router,
    "@/src/features/app/useAppAccess": appAccess,
    "@/src/features/auth/components/AuthScreenLoading": loadingModule,
  });
  const vendorAccess = loadTypeScript(
    "src/features/app/vendor-tabs/useVendorAccess.ts",
    {
      "@/src/config/supabaseClient": { supabase: approvedStore.client },
      "@/src/hooks/useAuth": authModule,
    },
  );
  const { withVendorAccess } = loadTypeScript(
    "src/features/app/vendor-tabs/components/withVendorAccess.tsx",
    {
      "expo-router": router,
      "@/src/features/app/vendor-tabs/useVendorAccess": vendorAccess,
      "@/src/features/app/vendor-tabs/components/VendorAccessError": {},
      "@/src/features/app/vendor-tabs/components/VendorPermission": {
        VendorPermission: () => React.createElement("VendorPermission"),
      },
      "@/src/features/auth/phoneAuth": phoneAuth,
    },
  );
  let root;

  await renderer.act(async () => {
    root = renderer.create(React.createElement(AppLayout));
  });
  assert.equal(root.root.findAllByType("VendorHome").length, 1);

  segments = ["(app)", "(vendor-screens)", "orders", "vendor-orders"];
  activeScreen = withVendorAccess(({ accessLoading }) =>
    React.createElement("VendorOrders", { loading: accessLoading }),
  );

  await renderer.act(async () => root.update(React.createElement(AppLayout)));
  assert.equal(root.root.findAllByType(Stack).length, 1);
  assert.equal(root.root.findAllByType("AccessLoading").length, 0);
  assert.equal(root.root.findByType("VendorOrders").props.loading, true);

  await renderer.act(async () => {
    pendingStore.resolve({
      data: { id: 7, vendor_status: "approved", market_id: 2 },
      error: null,
    });
  });
  await renderer.act(async () => root.update(React.createElement(AppLayout)));
  assert.equal(root.root.findByType("VendorOrders").props.loading, false);
  assert.equal(auth.vendorData.id, "7");

  segments = ["(app)", "(vendor-screens)", "orders", "vendor-details"];
  activeScreen = withVendorAccess(({ accessLoading }) =>
    React.createElement("VendorDetails", { loading: accessLoading }),
  );

  await renderer.act(async () => root.update(React.createElement(AppLayout)));
  assert.equal(root.root.findByType("VendorDetails").props.loading, false);
  assert.equal(approvedStore.queries.length, 1);
  assert.equal(refreshRoles.mock.callCount(), 0);

  auth.roles = ["consumer"];
  await renderer.act(async () => root.update(React.createElement(AppLayout)));
  assert.equal(root.root.findAllByType("VendorDetails").length, 0);
  assert.equal(root.root.findAllByType("VendorPermission").length, 1);
  assert.equal(stackMounts, 1);
  await renderer.act(async () => root.unmount());
});
