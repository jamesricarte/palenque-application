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
  marketLocationNames = ["Legazpi City, Albay", "Daraga, Albay"],
  vendorRows = [],
  selectedId = 1,
  modalAddressRows = [],
  modalAddressPromise,
  selectionHydrating = false,
  readProducts = (_params, rows) => ({ data: rows, error: null }),
} = {}) => {
  let home;
  let root;
  let gpsCalls = 0;
  let geocodeCoordinates;
  let vendorRequests = 0;
  let cartRefreshes = 0;
  let selectedChoice;
  let hydratingSelection = selectionHydrating;
  const refreshSelectedAddress = async () => null;
  const timers = [];
  const loadingStates = [];
  const productRequests = [];
  const rows = {
    categories: [{ name: "Vegetables", image_path: null }],
    markets: [
      {
        id: 1,
        name: "Legazpi",
        location_name: marketLocationNames[0],
        coordinates: savedCoordinates,
        vendors: [],
        image_path: null,
      },
      {
        id: 2,
        name: "Daraga",
        location_name: marketLocationNames[1],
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
        unit: "kg",
        image_path: null,
        vendor_first_name: "Maria",
        vendor_last_name: "Nena",
        cursor: "product-1",
      },
    ],
  };
  const supabase = {
    rpc(name, params) {
      assert.equal(name, "get_home_popular_products");
      productRequests.push(params);

      return Promise.resolve(readProducts(params, rows.products));
    },
    from(table) {
      const query = {};
      let range;

      ["select", "eq", "limit", "maybeSingle", "order", "in"].forEach(
        (method) => {
          query[method] = () => query;
        },
      );
      query.range = (start, end) => {
        range = [start, end];
        return query;
      };
      query.overrideTypes = () =>
        table === "products"
          ? Promise.resolve({
              data: rows.products.map((product) => ({
                id: product.id,
                categories: { name: "Seafood" },
              })),
              error: null,
            })
          : (modalAddressPromise ??
            Promise.resolve({
              data: modalAddressRows.slice(range[0], range[1] + 1),
              error: null,
            }));
      query.then = (resolve, reject) =>
        Promise.resolve({ data: rows[table], error: null }).then(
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
  const homeProductsApi = loadTypeScript(
    "src/features/app/consumer-tabs/home/homeProductsApi.ts",
    {
      "@/src/config/supabaseClient": { supabase },
      "@palenque/shared-utils": { getInitials: () => "MN" },
    },
  );
  const { useHome } = loadTypeScript(
    "src/features/app/consumer-tabs/home/useHome.ts",
    {
      react: React,
      "expo-router": {
        router: { push() {} },
        useFocusEffect(callback) {
          React.useEffect(callback, [callback]);
        },
      },
      "expo-location": location,
      "@/src/config/supabaseClient": { supabase },
      "@/src/config/supabaseFunctions": {
        supabaseFunctions: {
          get: async () => {
            vendorRequests += 1;
            return { data: { vendors: vendorRows } };
          },
        },
      },
      "@/src/hooks/useAuth": {
        useAuth: () => ({
          session: savedAddress ? { user: { id: "consumer" } } : null,
          isLoading: false,
        }),
      },
      "@/src/hooks/useBasketCount": {
        useBasketCount: () => ({
          basketCount: 0,
          fetchBasketCount: async () => {
            cartRefreshes += 1;
          },
        }),
      },
      "@/src/hooks/usePullToRefresh": pullToRefresh,
      "@/src/hooks/useSnackbar": {
        useSnackbar: () => ({ showSnackbar() {} }),
      },
      "@/src/hooks/useSelectedDeliveryAddress": {
        useSelectedDeliveryAddress: () => ({
          selectedAddress: savedAddress
            ? {
                id: selectedId,
                barangay: "Barangay 1",
                city: "Legazpi City",
                province: "Albay",
              }
            : null,
          selectedAddressId: savedAddress ? selectedId : null,
          isLoading: hydratingSelection,
          error: "",
          refreshAddress: refreshSelectedAddress,
          selectAddress(address) {
            selectedChoice = address;
          },
        }),
      },
      "@/src/features/app/checkout/address": {
        checkoutAddressColumns: "id, barangay, city, province",
      },
      "@palenque/shared-utils": { getInitials: () => "MN" },
      "@/src/features/app/consumer-tabs/home/deliveryAddressLabel": {
        formatDeliveryAddressLabel: (address) =>
          address
            ? [address.barangay, address.city, address.province].join(", ")
            : "No location",
      },
      "@/src/features/app/consumer-tabs/home/locationUtils": locationUtils,
      "@/src/features/app/consumer-tabs/home/homeProductsApi": homeProductsApi,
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
    get selectedChoice() {
      return selectedChoice;
    },
    async finishSelectionHydration() {
      hydratingSelection = false;
      await renderer.act(async () => {
        root.update(React.createElement(Probe, { hydrated: true }));
      });
    },
    timers,
    loadingStates,
    productRequests,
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
    position: async () => {
      throw new Error("Location services are disabled");
    },
    readProducts({ page_cursor: cursor }, rows) {
      productTemplate = rows[0];

      if (cursor) return pendingPage.promise;
      firstPages += 1;
      if (firstPages > 1) return pendingRefresh.promise;

      return {
        data: Array.from({ length: 13 }, (_, index) => ({
          ...productTemplate,
          id: index + 1,
          cursor: `product-${index + 1}`,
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

test("reaching the end requests one cursor page and waits for an explicit retry after failure", async () => {
  const pendingPage = deferred();
  let nextPageRequests = 0;

  const mounted = await mountHome({
    permission: "denied",
    readProducts({ page_cursor: cursor }, [template]) {
      if (!cursor) {
        return {
          data: Array.from({ length: 13 }, (_, index) => ({
            ...template,
            id: index + 1,
            cursor: `product-${index + 1}`,
          })),
          error: null,
        };
      }

      assert.equal(cursor, "product-12");
      nextPageRequests += 1;

      return nextPageRequests === 1
        ? pendingPage.promise
        : { data: [{ ...template, id: 13 }], error: null };
    },
  });

  try {
    assert.equal(mounted.productRequests[0].result_limit, 13);
    assert.equal(mounted.home.popularItems.length, 12);
    assert.equal(mounted.home.popularItems[0].price, "₱ 190.00/kg");
    assert.equal(mounted.home.popularItems[0].vendor, "Maria Nena");

    await renderer.act(async () => {
      mounted.home.handleEndReached();
      mounted.home.handleEndReached();
    });

    assert.equal(nextPageRequests, 1);
    assert.equal(mounted.home.loadingMore, true);

    await renderer.act(async () => {
      pendingPage.resolve({ data: null, error: new Error("Connection lost") });
    });

    assert.equal(mounted.home.moreProductsError, true);
    assert.equal(mounted.home.popularItems.length, 12);

    await renderer.act(async () => mounted.home.handleEndReached());
    assert.equal(nextPageRequests, 1);

    await renderer.act(async () => mounted.home.handleLoadMore());
    await renderer.act(async () => mounted.home.handleEndReached());

    assert.equal(nextPageRequests, 2);
    assert.equal(mounted.home.popularItems.at(-1).id, "13");
    assert.equal(mounted.home.hasMoreProducts, false);
    assert.equal(mounted.home.moreProductsError, false);
  } finally {
    await mounted.unmount();
  }
});

test("device ranking replaces the saved-address results and ignores an older page response", async () => {
  const pendingPosition = deferred();
  const pendingPage = deferred();
  let productTemplate;

  const mounted = await mountHome({
    position: () => pendingPosition.promise,
    readProducts(params, [template]) {
      productTemplate = template;

      if (params.page_cursor) return pendingPage.promise;

      if (params.consumer_latitude === deviceCoordinates.latitude) {
        return { data: [{ ...template, id: 25 }], error: null };
      }

      return {
        data: Array.from({ length: 13 }, (_, index) => ({
          ...template,
          id: index + 1,
          cursor: `product-${index + 1}`,
        })),
        error: null,
      };
    },
  });

  try {
    await renderer.act(async () => mounted.home.handleEndReached());
    await renderer.act(async () =>
      pendingPosition.resolve({ coords: deviceCoordinates }),
    );

    assert.equal(mounted.home.loadingMore, false);
    assert.equal(mounted.home.popularItems[0].id, "25");

    await renderer.act(async () => {
      pendingPage.resolve({
        data: [{ ...productTemplate, id: 13 }],
        error: null,
      });
    });

    assert.equal(mounted.home.popularItems.length, 1);
    assert.equal(mounted.home.popularItems[0].id, "25");
    assert.equal(mounted.home.hasMoreProducts, false);
  } finally {
    await mounted.unmount();
  }
});

test("weekly vendors use the public market's display name when supplied", async () => {
  const mounted = await mountHome({
    permission: "denied",
    vendorRows: [
      { id: 1, firstName: "Maria", marketName: "Daraga" },
      { id: 2, firstName: "Jo", marketName: "Legazpi City Public Market" },
      { id: 3, firstName: "Pedro" },
    ],
  });

  try {
    assert.equal(
      mounted.home.popularVendors[0].marketName,
      "Daraga Public Market",
    );
    assert.equal(
      mounted.home.popularVendors[1].marketName,
      "Legazpi City Public Market",
    );
    assert.equal(mounted.home.popularVendors[2].marketName, null);
  } finally {
    await mounted.unmount();
  }
});

test("home renders before GPS and then ranks markets and products from the device coordinates", async () => {
  const pendingPosition = deferred();
  const mounted = await mountHome({ position: () => pendingPosition.promise });

  try {
    assert.equal(mounted.home.loading, false);
    assert.equal(mounted.home.hasError, false);
    assert.equal(mounted.home.categories[0].label, "Vegetables");
    assert.equal(mounted.home.popularItems[0].name, "Tuna");
    assert.equal(
      mounted.home.deliveryLocation,
      "Barangay 1, Legazpi City, Albay",
    );
    assert.equal(mounted.home.deviceLocationLabel, "Albay, Legazpi City");
    assert.equal(mounted.home.nearbyMarkets[0].id, "1");
    assert.equal(mounted.home.nearbyMarkets[0].address, "Legazpi City, Albay");
    assert.equal(mounted.home.nearbyMarkets[0].distanceInKm, 0);
    assert.equal(mounted.gpsCalls, 1);
    assert.equal(mounted.productRequests.length, 1);
    assert.equal(
      mounted.productRequests[0].consumer_latitude,
      savedCoordinates.latitude,
    );
    assert.equal(
      mounted.productRequests[0].consumer_longitude,
      savedCoordinates.longitude,
    );

    const afterInitialRender = mounted.loadingStates.length;

    await renderer.act(async () =>
      pendingPosition.resolve({ coords: deviceCoordinates }),
    );

    assert.equal(
      mounted.home.deliveryLocation,
      "Barangay 1, Legazpi City, Albay",
    );
    assert.equal(mounted.home.deviceLocationLabel, "Albay, Daraga");
    assert.equal(
      mounted.geocodeCoordinates.latitude,
      deviceCoordinates.latitude,
    );
    assert.equal(
      mounted.geocodeCoordinates.longitude,
      deviceCoordinates.longitude,
    );
    assert.equal(mounted.home.nearbyMarkets[0].id, "2");
    assert.equal(mounted.home.nearbyMarkets[0].address, "Daraga, Albay");
    assert.equal(mounted.home.nearbyMarkets[0].distanceInKm, 0);
    assert.ok(mounted.home.nearbyMarkets[1].distanceInKm > 4);
    assert.equal(mounted.productRequests.length, 2);
    assert.equal(
      mounted.productRequests[1].consumer_latitude,
      deviceCoordinates.latitude,
    );
    assert.equal(
      mounted.productRequests[1].consumer_longitude,
      deviceCoordinates.longitude,
    );
    assert.equal(mounted.productRequests[1].page_cursor, undefined);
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
    assert.equal(mounted.home.deviceLocationLabel, "Albay, Legazpi City");
    assert.equal(mounted.home.nearbyMarkets[0].id, "1");
    assert.equal(mounted.home.nearbyMarkets[0].address, "Legazpi City, Albay");
    assert.equal(mounted.home.nearbyMarkets[0].distanceInKm, 0);
    assert.equal(mounted.productRequests.length, 1);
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
    assert.equal(mounted.home.deviceLocationLabel, "Albay, Legazpi City");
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

    assert.equal(mounted.home.deviceLocationLabel, "Albay, Legazpi City");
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
    assert.equal(mounted.home.deviceLocationLabel, "Current location");
    assert.equal(mounted.home.nearbyMarkets[0].id, "2");
    assert.equal(mounted.home.nearbyMarkets[0].address, "Daraga, Albay");
    assert.equal(mounted.home.nearbyMarkets[0].distanceInKm, 0);
    assert.equal(mounted.home.hasError, false);
  } finally {
    await mounted.unmount();
  }
});

test("guests without location permission see honest unavailable text without a fabricated address", async () => {
  const mounted = await mountHome({
    permission: "denied",
    savedAddress: false,
    marketLocationNames: [" ", "Daraga, Albay"],
  });

  try {
    assert.equal(mounted.home.deliveryLocation, "No location");
    assert.equal(mounted.home.deviceLocationLabel, "Location unavailable");
    assert.equal(mounted.home.nearbyMarkets[0].address, "Location unavailable");
    assert.equal(mounted.home.nearbyMarkets[1].address, "Daraga, Albay");
    assert.equal(mounted.home.nearbyMarkets[1].distanceInKm, null);
    assert.equal(mounted.productRequests.length, 1);
    assert.equal(mounted.productRequests[0].consumer_latitude, undefined);
    assert.equal(mounted.home.isLoggedIn, false);
    assert.equal(mounted.home.hasError, false);
    assert.equal(mounted.home.popularItems.length, 1);
  } finally {
    await mounted.unmount();
  }
});

test("delivery address sheet pages through all owned addresses and keeps a later selection visible", async () => {
  const modalAddressRows = Array.from({ length: 25 }, (_, index) => ({
    id: index + 1,
    barangay: `Barangay ${index + 1}`,
    city: "Legazpi City",
    province: "Albay",
    street_address: `Street ${index + 1}`,
    postal_code: null,
    is_default: false,
    address_types: { display_name: "Home" },
  }));
  const mounted = await mountHome({
    permission: "denied",
    selectedId: 25,
    modalAddressRows,
  });

  try {
    await renderer.act(async () =>
      mounted.home.handleOpenDeliveryAddressSheet(),
    );

    assert.equal(mounted.home.addressSheetVisible, true);
    assert.equal(mounted.home.deliveryAddresses[0].id, 25);
    assert.equal(mounted.home.deliveryAddresses.length, 21);
    assert.equal(mounted.home.addressesHasMore, true);

    await renderer.act(async () =>
      mounted.home.handleLoadMoreDeliveryAddresses(),
    );

    assert.equal(mounted.home.deliveryAddresses.length, 25);
    assert.equal(mounted.home.addressesHasMore, false);

    await renderer.act(async () =>
      mounted.home.handleSelectDeliveryAddress(24),
    );

    assert.equal(mounted.selectedChoice.id, 24);
    assert.equal(mounted.home.addressSheetVisible, false);
  } finally {
    await mounted.unmount();
  }
});

test("address hydration does not strand a sheet page already loading", async () => {
  const pendingAddresses = deferred();
  const mounted = await mountHome({
    permission: "denied",
    selectionHydrating: true,
    modalAddressPromise: pendingAddresses.promise,
  });

  try {
    await renderer.act(async () =>
      mounted.home.handleOpenDeliveryAddressSheet(),
    );

    assert.equal(mounted.home.addressesLoading, true);

    await mounted.finishSelectionHydration();

    await renderer.act(async () =>
      pendingAddresses.resolve({
        data: [
          {
            id: 1,
            barangay: "Barangay 1",
            city: "Legazpi City",
            province: "Albay",
          },
        ],
        error: null,
      }),
    );

    assert.equal(mounted.home.addressesLoading, false);
    assert.equal(mounted.home.addressSheetVisible, true);
    assert.equal(mounted.home.deliveryAddresses.length, 1);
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

test("home category metadata preserves the product ranking order", async () => {
  const rankedRows = [7, 2].map((identifier) => ({
    id: identifier,
    name: `Product ${identifier}`,
    price: 10,
    unit: "piece",
    cursor: `cursor-${identifier}`,
  }));
  const api = loadTypeScript(
    "src/features/app/consumer-tabs/home/homeProductsApi.ts",
    {
      "@/src/config/supabaseClient": {
        supabase: {
          rpc: async () => ({ data: rankedRows, error: null }),
          from: () => ({
            select: () => ({
              in: (column, identifiers) => {
                assert.equal(column, "id");
                assert.deepEqual(Array.from(identifiers), [7, 2]);

                return {
                  overrideTypes: async () => ({
                    data: [
                      { id: 2, categories: { name: "Seafood" } },
                      { id: 7, categories: { name: "Vegetables" } },
                    ],
                    error: null,
                  }),
                };
              },
            }),
          }),
        },
      },
      "@palenque/shared-utils": { getInitials: () => "MV" },
    },
  );
  const page = await api.fetchHomeProducts(null);

  assert.deepEqual(
    Array.from(page.products, (product) => product.id),
    ["7", "2"],
  );
  assert.deepEqual(
    Array.from(page.products, (product) => product.category),
    ["Vegetables", "Seafood"],
  );
});
