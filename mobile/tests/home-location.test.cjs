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

const loadTypeScript = (relativePath, mocks = {}, globals = {}) => {
  const filename = path.join(projectRoot, relativePath);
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
      console,
      setTimeout,
      ...globals,
      require(moduleName) {
        if (Object.hasOwn(mocks, moduleName)) return mocks[moduleName];

        return require(require.resolve(moduleName, { paths: [projectRoot] }));
      },
    },
    { filename },
  );

  return loadedModule.exports;
};
const locationUtils = loadTypeScript(
  "src/features/app/consumer-tabs/home/locationUtils.ts",
);
const pullToRefresh = loadTypeScript("src/hooks/usePullToRefresh.ts", {
  react: React,
});
const savedCoordinates = { latitude: 13.14, longitude: 123.74 };
const deviceCoordinates = { latitude: 13.16, longitude: 123.7 };

const deferred = () => {
  let resolve;
  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
};

const mountHome = async ({
  permission = "granted",
  position,
  geocode,
  savedAddress = true,
  readTable = (_table, _offset, rows) => ({ data: rows, error: null }),
} = {}) => {
  let home;
  let root;
  let gpsCalls = 0;
  let geocodeCoordinates;
  let vendorRequests = 0;
  let cartRefreshes = 0;
  const timers = [];
  const loadingStates = [];
  const rows = {
    categories: [{ name: "Vegetables", image_path: null }],
    markets: [
      {
        id: 1,
        name: "Legazpi",
        coordinates: savedCoordinates,
        vendors: [],
        image_path: null,
      },
      {
        id: 2,
        name: "Daraga",
        coordinates: deviceCoordinates,
        vendors: [],
        image_path: null,
      },
    ],
    addresses: savedAddress
      ? {
          province: "Albay",
          city: "Legazpi City",
          coordinates: savedCoordinates,
        }
      : null,
    products: [
      {
        id: 1,
        name: "Tuna",
        price: 190,
        unit: 1,
        units: { name: "kg" },
        image_path: null,
        vendors: { users: { first_name: "Maria", last_name: "Nena" } },
      },
    ],
  };
  const supabase = {
    from(table) {
      const query = {};
      let offset = 0;

      ["select", "eq", "gt", "order", "limit", "maybeSingle"].forEach(
        (method) => {
          query[method] = () => query;
        },
      );
      query.range = (start) => {
        offset = start;
        return query;
      };
      query.then = (resolve, reject) =>
        Promise.resolve(readTable(table, offset, rows[table])).then(
          resolve,
          reject,
        );

      return query;
    },
  };
  const location = {
    Accuracy: { Balanced: 3 },
    requestForegroundPermissionsAsync: async () => ({ status: permission }),
    getCurrentPositionAsync: async () => {
      gpsCalls += 1;

      return position ? position() : { coords: deviceCoordinates };
    },
    reverseGeocodeAsync: async (coordinates) => {
      geocodeCoordinates = coordinates;

      return geocode ? geocode() : [{ subregion: "Albay", city: "Daraga" }];
    },
  };
  const { useHome } = loadTypeScript(
    "src/features/app/consumer-tabs/home/useHome.ts",
    {
      react: React,
      "expo-router": { router: { push() {} } },
      "expo-location": location,
      "@/src/config/supabaseClient": { supabase },
      "@/src/config/supabaseFunctions": {
        supabaseFunctions: {
          get: async () => {
            vendorRequests += 1;
            return { data: { vendors: [] } };
          },
        },
      },
      "@/src/hooks/useAuth": {
        useAuth: () => ({
          session: savedAddress ? { user: { id: "consumer" } } : null,
          isLoading: false,
        }),
      },
      "@/src/hooks/useCartCount": {
        useCartCount: () => ({
          cartCount: 0,
          fetchCartCount: async () => {
            cartRefreshes += 1;
          },
        }),
      },
      "@/src/hooks/usePullToRefresh": pullToRefresh,
      "@/src/hooks/useSnackbar": {
        useSnackbar: () => ({ showSnackbar() {} }),
      },
      "@/src/utils/getInitials": { getInitials: () => "MN" },
      "@/src/features/app/consumer-tabs/home/locationUtils": locationUtils,
    },
    {
      setTimeout(callback, duration) {
        timers.push({ callback, duration });
        return timers.length;
      },
    },
  );

  function Probe() {
    home = useHome();
    loadingStates.push(home.loading);

    return null;
  }

  await renderer.act(async () => {
    root = renderer.create(React.createElement(Probe));
  });

  return {
    get home() {
      return home;
    },
    get gpsCalls() {
      return gpsCalls;
    },
    get geocodeCoordinates() {
      return geocodeCoordinates;
    },
    get vendorRequests() {
      return vendorRequests;
    },
    get cartRefreshes() {
      return cartRefreshes;
    },
    timers,
    loadingStates,
    async unmount() {
      await renderer.act(async () => root.unmount());
    },
  };
};

test("pull refresh keeps home content visible and discards the older product page", async () => {
  const pendingPage = deferred();
  const pendingRefresh = deferred();
  let firstPages = 0;
  let productTemplate;

  const mounted = await mountHome({
    readTable(table, offset, rows) {
      if (table !== "products") return { data: rows, error: null };

      productTemplate = rows[0];

      if (offset > 0) return pendingPage.promise;
      firstPages += 1;
      if (firstPages > 1) return pendingRefresh.promise;

      return {
        data: Array.from({ length: 13 }, (_, index) => ({
          ...productTemplate,
          id: index + 1,
        })),
        error: null,
      };
    },
  });

  try {
    assert.equal(mounted.home.hasMoreProducts, true);

    await renderer.act(async () => {
      void mounted.home.handleLoadMore();
    });
    await renderer.act(async () => {
      void mounted.home.handleRefresh();
      void mounted.home.handleRefresh();
    });

    assert.equal(mounted.home.refreshing, true);
    assert.equal(mounted.home.loading, false);
    assert.equal(mounted.home.popularItems.length, 12);
    assert.equal(firstPages, 2);
    assert.equal(mounted.vendorRequests, 2);
    assert.equal(mounted.cartRefreshes, 1);

    await renderer.act(async () => {
      pendingRefresh.resolve({
        data: [{ ...productTemplate, id: 30 }],
        error: null,
      });
    });
    await renderer.act(async () => {
      pendingPage.resolve({
        data: [{ ...productTemplate, id: 13 }],
        error: null,
      });
    });

    assert.equal(mounted.home.refreshing, false);
    assert.equal(mounted.home.loadingMore, false);
    assert.equal(mounted.home.popularItems.length, 1);
    assert.equal(mounted.home.popularItems[0].id, "30");
    assert.equal(mounted.gpsCalls, 1);
  } finally {
    await mounted.unmount();
  }
});

test("home content renders before GPS resolves, then device location replaces the saved label and market order", async () => {
  const pendingPosition = deferred();
  const mounted = await mountHome({ position: () => pendingPosition.promise });

  try {
    assert.equal(mounted.home.loading, false);
    assert.equal(mounted.home.hasError, false);
    assert.equal(mounted.home.categories[0].label, "Vegetables");
    assert.equal(mounted.home.popularItems[0].name, "Tuna");
    assert.equal(mounted.home.deliveryLocation, "Albay, Legazpi City");
    assert.equal(mounted.home.nearbyMarkets[0].id, "1");
    assert.equal(mounted.home.nearbyMarkets[0].address, "0 m");
    assert.equal(mounted.gpsCalls, 1);

    const afterInitialRender = mounted.loadingStates.length;

    await renderer.act(async () =>
      pendingPosition.resolve({ coords: deviceCoordinates }),
    );

    assert.equal(mounted.home.deliveryLocation, "Albay, Daraga");
    assert.equal(
      mounted.geocodeCoordinates.latitude,
      deviceCoordinates.latitude,
    );
    assert.equal(
      mounted.geocodeCoordinates.longitude,
      deviceCoordinates.longitude,
    );
    assert.equal(mounted.home.nearbyMarkets[0].id, "2");
    assert.equal(mounted.home.nearbyMarkets[0].address, "0 m");
    assert.ok(mounted.home.nearbyMarkets[1].distanceInKm > 4);
    assert.ok(
      mounted.loadingStates
        .slice(afterInitialRender)
        .every((loading) => loading === false),
    );
  } finally {
    await mounted.unmount();
  }
});

test("denied location permission preserves the saved delivery address and distances without requesting GPS", async () => {
  const mounted = await mountHome({ permission: "denied" });

  try {
    assert.equal(mounted.home.loading, false);
    assert.equal(mounted.home.hasError, false);
    assert.equal(mounted.home.deliveryLocation, "Albay, Legazpi City");
    assert.equal(mounted.home.nearbyMarkets[0].id, "1");
    assert.equal(mounted.home.nearbyMarkets[0].address, "0 m");
    assert.equal(mounted.gpsCalls, 0);
  } finally {
    await mounted.unmount();
  }
});

test("unavailable GPS preserves the saved delivery location and usable content", async () => {
  const mounted = await mountHome({
    position: async () => {
      throw new Error("Location services are disabled");
    },
  });

  try {
    assert.equal(mounted.home.deliveryLocation, "Albay, Legazpi City");
    assert.equal(mounted.home.nearbyMarkets[0].id, "1");
    assert.equal(mounted.home.loading, false);
    assert.equal(mounted.home.hasError, false);
    assert.equal(mounted.home.popularItems.length, 1);
  } finally {
    await mounted.unmount();
  }
});

test("GPS timeout keeps the saved location while the home screen remains available", async () => {
  const pendingPosition = deferred();
  const mounted = await mountHome({ position: () => pendingPosition.promise });

  try {
    assert.equal(mounted.home.loading, false);
    const timeout = mounted.timers.find((timer) => timer.duration === 12000);

    assert.ok(timeout);
    await renderer.act(async () => timeout.callback());

    assert.equal(mounted.home.deliveryLocation, "Albay, Legazpi City");
    assert.equal(mounted.home.hasError, false);
    assert.equal(mounted.home.nearbyMarkets[0].id, "1");
  } finally {
    await mounted.unmount();
  }
});

test("unavailable reverse geocoding retains real device distances with a truthful location label", async () => {
  const mounted = await mountHome({
    geocode: async () => {
      throw new Error("Geocoder unavailable");
    },
  });

  try {
    assert.equal(mounted.home.deliveryLocation, "Current location");
    assert.equal(mounted.home.nearbyMarkets[0].id, "2");
    assert.equal(mounted.home.nearbyMarkets[0].address, "0 m");
    assert.equal(mounted.home.hasError, false);
  } finally {
    await mounted.unmount();
  }
});

test("guests without location permission see honest unavailable text without a fabricated address", async () => {
  const mounted = await mountHome({
    permission: "denied",
    savedAddress: false,
  });

  try {
    assert.equal(mounted.home.deliveryLocation, "Location unavailable");
    assert.equal(mounted.home.nearbyMarkets[0].address, "Distance unavailable");
    assert.equal(mounted.home.isLoggedIn, false);
    assert.equal(mounted.home.hasError, false);
    assert.equal(mounted.home.popularItems.length, 1);
  } finally {
    await mounted.unmount();
  }
});

test("saved coordinate validation rejects nonfinite and out-of-range points", () => {
  assert.equal(locationUtils.isCoordinates(savedCoordinates), true);
  assert.equal(
    locationUtils.isCoordinates({ latitude: 0, longitude: 0 }),
    true,
  );
  assert.equal(
    locationUtils.isCoordinates({ latitude: NaN, longitude: 123 }),
    false,
  );
  assert.equal(
    locationUtils.isCoordinates({ latitude: 13, longitude: Infinity }),
    false,
  );
  assert.equal(
    locationUtils.isCoordinates({ latitude: 91, longitude: 123 }),
    false,
  );
  assert.equal(
    locationUtils.isCoordinates({ latitude: 13, longitude: -181 }),
    false,
  );
  assert.equal(
    locationUtils.isCoordinates({ latitude: "13", longitude: 123 }),
    false,
  );
  assert.equal(locationUtils.isCoordinates(null), false);
});
