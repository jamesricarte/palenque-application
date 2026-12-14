const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const ts = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const filename = path.join(
  __dirname,
  "../src/features/app/checkout/useCheckout.ts",
);
const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;

const createCheckout = async (
  params,
  {
    addresses = [],
    selectedDeliveryAddress = null,
    submit = async () => ({ orderId: 28 }),
    loadQuote,
  } = {},
) => {
  const routes = [];
  const requests = [];
  const submitted = [];
  const filters = [];
  const quote = { quoteKey: "verified-quote", total: 25 };
  let checkout;
  let root;
  let uuidCalls = 0;
  let currentAddresses = addresses;
  let currentSelectedDeliveryAddress = selectedDeliveryAddress;
  let focusEffect;
  let focusCleanup;
  const refreshSelectedDeliveryAddress = async () =>
    currentSelectedDeliveryAddress;
  const query = {
    select: () => query,
    eq: (column, value) => {
      filters.push([column, value]);
      return query;
    },
    order: () => query,
    limit: async () => ({ data: currentAddresses, error: null }),
  };
  const mocks = {
    react: React,
    "expo-crypto": {
      randomUUID: () => {
        uuidCalls += 1;
        return "96fe60d3-aee1-4dba-862f-6aed56c7380e";
      },
    },
    "expo-router": {
      router: {
        replace: (route) => routes.push(route),
        push: (route) => routes.push(route),
      },
      useFocusEffect: (effect) =>
        React.useEffect(() => {
          focusEffect = effect;
          focusCleanup = effect();
          return () => focusCleanup?.();
        }, [effect]),
      useLocalSearchParams: () => params,
    },
    "@/src/hooks/useAuth": {
      useAuth: () => ({
        isLoading: false,
        session: { user: { id: "buyer" } },
      }),
    },
    "@/src/hooks/useSelectedDeliveryAddress": {
      useSelectedDeliveryAddress: () => ({
        selectedAddress: currentSelectedDeliveryAddress,
        selectedAddressId: currentSelectedDeliveryAddress?.id ?? null,
        isLoading: false,
        error: "",
        refreshAddress: refreshSelectedDeliveryAddress,
        selectAddress: () => {},
      }),
    },
    "@/src/config/supabaseClient": { supabase: { from: () => query } },
    "@/src/features/app/checkout/address": { checkoutAddressColumns: "id" },
    "@/src/features/app/ordering/api": {
      getOrderQuote: async (request) => {
        requests.push(request);
        return loadQuote ? loadQuote(request) : quote;
      },
      placeOrder: async (...args) => {
        submitted.push(args);
        return submit();
      },
    },
  };
  const module = { exports: {} };

  vm.runInNewContext(source, {
    module,
    exports: module.exports,
    Error,
    require: (name) => mocks[name],
  });

  function CheckoutProbe() {
    checkout = module.exports.useCheckout();
    return null;
  }

  await renderer.act(async () => {
    root = renderer.create(React.createElement(CheckoutProbe));
  });

  return {
    setAddresses: (next) => {
      currentAddresses = next;
    },
    setSelectedDeliveryAddress: (next) => {
      currentSelectedDeliveryAddress = next;
    },
    refocus: () =>
      renderer.act(async () => {
        focusCleanup?.();
        focusCleanup = focusEffect();
      }),
    requests,
    submitted,
    routes,
    filters,
    quote,
    get uuidCalls() {
      return uuidCalls;
    },
    get current() {
      return checkout;
    },
    close: () => renderer.act(() => root.unmount()),
  };
};

test("pickup proceeds without loading or sending a delivery address", async (context) => {
  const app = await createCheckout({ vendorId: "2", fulfillment: "pickup" });
  context.after(app.close);

  assert.equal(app.current.canPlaceOrder, true);
  assert.deepEqual(app.filters, []);

  await renderer.act(async () => app.current.handlePlaceOrder());

  assert.equal(app.submitted.length, 1);
  assert.equal(app.submitted[0][1], null);
  assert.equal(app.submitted[0][3], app.quote);
  assert.equal(app.routes[0].pathname, "/(app)/orders/order-confirmation");
  assert.equal(app.routes[0].params.orderId, "28");
});

test("delivery requires an owned saved or newly added address", async (context) => {
  const app = await createCheckout({ vendorId: "2", fulfillment: "delivery" });
  context.after(app.close);

  assert.deepEqual(app.filters, [
    ["owner_type", "user"],
    ["owner_id", "buyer"],
  ]);
  assert.equal(app.current.canPlaceOrder, false);

  await renderer.act(async () => app.current.handlePlaceOrder());
  assert.equal(app.submitted.length, 0);

  const address = { id: 6, street_address: "8 Market Road" };

  app.setAddresses([address]);
  await app.refocus();
  assert.equal(app.current.selectedAddress, address);
  assert.equal(app.current.canPlaceOrder, true);

  await renderer.act(async () => app.current.handlePlaceOrder());
  assert.equal(app.submitted[0][1], address.id);
});

test("direct checkout preserves portion and reuses its key after a failed request", async (context) => {
  let tries = 0;
  const app = await createCheckout(
    {
      vendorId: "2",
      fulfillment: "pickup",
      productId: "14",
      quantity: "2",
      portionGrams: "250",
    },
    {
      async submit() {
        tries += 1;
        if (tries === 1) throw new Error("Network interrupted");

        return { orderId: 29 };
      },
    },
  );
  context.after(app.close);

  assert.equal(app.requests[0].directItem.productId, 14);
  assert.equal(app.requests[0].directItem.quantity, 2);
  assert.equal(app.requests[0].directItem.portionGrams, 250);

  await renderer.act(async () => {
    await Promise.all([
      app.current.handlePlaceOrder(),
      app.current.handlePlaceOrder(),
    ]);
  });

  assert.equal(app.current.orderError, "Network interrupted");
  assert.equal(app.submitted.length, 1);

  await renderer.act(async () => app.current.handlePlaceOrder());

  assert.equal(app.submitted[1][2], app.submitted[0][2]);
  assert.equal(app.uuidCalls, 1);
  assert.equal(app.routes[0].params.orderId, "29");
});

test("invalid direct checkout cannot fall back to the vendor cart", async (context) => {
  const app = await createCheckout({
    vendorId: "2",
    fulfillment: "pickup",
    productId: "14",
    quantity: "2",
  });
  context.after(app.close);

  assert.equal(app.current.canPlaceOrder, false);
  assert.deepEqual(app.requests, []);
});

test("direct checkout refreshes fulfillment pricing before allowing delivery", async (context) => {
  let finishDeliveryQuote;
  const deliveryQuote = new Promise((resolve) => {
    finishDeliveryQuote = resolve;
  });
  const app = await createCheckout(
    {
      vendorId: "2",
      fulfillment: "pickup",
      productId: "14",
      quantity: "2",
      portionGrams: "250",
    },
    {
      addresses: [{ id: 6 }],
      loadQuote: (request) =>
        request.fulfillment === "delivery"
          ? deliveryQuote
          : { quoteKey: "pickup", total: 25 },
    },
  );

  context.after(app.close);
  assert.equal(app.current.directCheckout, true);
  assert.equal(app.current.canPlaceOrder, true);

  await renderer.act(async () =>
    app.current.changeDirectFulfillment("delivery"),
  );

  assert.equal(app.requests[1].fulfillment, "delivery");
  assert.equal(app.requests[1].directItem.portionGrams, 250);
  assert.equal(app.current.canPlaceOrder, false);

  await renderer.act(async () =>
    finishDeliveryQuote({ quoteKey: "delivery", total: 75 }),
  );

  assert.equal(app.current.canPlaceOrder, true);
  assert.equal(app.current.quote.total, 75);

  await renderer.act(async () => app.current.handlePlaceOrder());

  assert.equal(app.submitted[0][0].fulfillment, "delivery");
  assert.equal(app.submitted[0][1], 6);
});

test("checkout opens address management and refreshes edited or deleted addresses on return", async (context) => {
  const app = await createCheckout(
    { vendorId: "2", fulfillment: "delivery" },
    { addresses: [{ id: 6, street_address: "Old street" }] },
  );
  context.after(app.close);

  await renderer.act(() => app.current.openAddressForm());
  assert.equal(app.routes[0], "/(app)/addresses");

  app.setAddresses([{ id: 6, street_address: "Updated street" }]);
  await app.refocus();
  assert.equal(app.current.selectedAddress.street_address, "Updated street");

  app.setAddresses([]);
  await app.refocus();
  assert.equal(app.current.selectedAddress, undefined);
  assert.equal(app.current.canPlaceOrder, false);
});

test("delivery initially selects the default address among multiple addresses", async (context) => {
  const addresses = [
    { id: 8, is_default: false },
    { id: 6, is_default: true },
  ];
  const app = await createCheckout(
    { vendorId: "2", fulfillment: "delivery" },
    { addresses },
  );
  context.after(app.close);

  assert.equal(app.current.selectedAddress, addresses[1]);
  assert.equal(app.current.canPlaceOrder, true);

  await renderer.act(async () => app.current.handlePlaceOrder());

  assert.equal(app.submitted[0][1], 6);
});

test("the locally selected delivery address overrides the default at checkout", async (context) => {
  const addresses = [
    { id: 8, is_default: true },
    { id: 6, is_default: false },
  ];
  const app = await createCheckout(
    { vendorId: "2", fulfillment: "delivery" },
    { addresses, selectedDeliveryAddress: addresses[1] },
  );
  context.after(app.close);

  assert.equal(app.current.selectedAddress, addresses[1]);

  await renderer.act(async () => app.current.handlePlaceOrder());

  assert.equal(app.submitted[0][1], 6);
});

test("the locally selected address remains available beyond checkout's first page", async (context) => {
  const selectedDeliveryAddress = { id: 2, is_default: false };
  const app = await createCheckout(
    { vendorId: "2", fulfillment: "delivery" },
    {
      addresses: [
        { id: 10, is_default: true },
        { id: 9, is_default: false },
      ],
      selectedDeliveryAddress,
    },
  );
  context.after(app.close);

  assert.equal(app.current.selectedAddress, selectedDeliveryAddress);
  assert.equal(app.current.addresses[0], selectedDeliveryAddress);
  assert.equal(app.current.canPlaceOrder, true);
});

test("delivery automatically selects a sole address without a default flag", async (context) => {
  const address = { id: 8, is_default: false };
  const app = await createCheckout(
    { vendorId: "2", fulfillment: "delivery" },
    { addresses: [address] },
  );
  context.after(app.close);

  assert.equal(app.current.selectedAddress, address);
  assert.equal(app.current.canPlaceOrder, true);
});

test("multiple addresses without a default require an explicit selection", async (context) => {
  const addresses = [
    { id: 8, is_default: false },
    { id: 6, is_default: false },
  ];
  const app = await createCheckout(
    { vendorId: "2", fulfillment: "delivery" },
    { addresses },
  );
  context.after(app.close);

  assert.equal(app.current.selectedAddress, undefined);
  assert.equal(app.current.canPlaceOrder, false);

  await renderer.act(async () => app.current.handlePlaceOrder());

  assert.equal(app.submitted.length, 0);

  await renderer.act(() => app.current.selectAddress(6));

  assert.equal(app.current.selectedAddress, addresses[1]);
  assert.equal(app.current.canPlaceOrder, true);
});

test("refresh preserves a manual address selection and falls back after its deletion", async (context) => {
  const app = await createCheckout(
    { vendorId: "2", fulfillment: "delivery" },
    {
      addresses: [
        { id: 8, is_default: true },
        { id: 6, is_default: false },
      ],
    },
  );
  context.after(app.close);

  await renderer.act(() => app.current.selectAddress(6));

  app.setAddresses([
    { id: 9, is_default: true },
    { id: 8, is_default: false },
    { id: 6, is_default: false },
  ]);
  await app.refocus();

  assert.equal(app.current.selectedAddress.id, 6);

  app.setAddresses([
    { id: 9, is_default: true },
    { id: 8, is_default: false },
  ]);
  await app.refocus();

  assert.equal(app.current.selectedAddress.id, 9);
});

test("checkout uses the updated shared fallback after the selected address is deleted", async (context) => {
  const selectedDeliveryAddress = { id: 6, is_default: false };
  const defaultAddress = { id: 9, is_default: true };
  const app = await createCheckout(
    { vendorId: "2", fulfillment: "delivery" },
    {
      addresses: [defaultAddress, selectedDeliveryAddress],
      selectedDeliveryAddress,
    },
  );
  context.after(app.close);

  assert.equal(app.current.selectedAddress.id, 6);

  app.setAddresses([defaultAddress]);
  app.setSelectedDeliveryAddress(defaultAddress);
  await app.refocus();

  assert.equal(app.current.selectedAddress.id, 9);
  assert.equal(app.current.canPlaceOrder, true);
});

test("deleting a selected address with no remaining default requires reselection", async (context) => {
  const app = await createCheckout(
    { vendorId: "2", fulfillment: "delivery" },
    {
      addresses: [
        { id: 9, is_default: true },
        { id: 8, is_default: false },
        { id: 6, is_default: false },
      ],
    },
  );
  context.after(app.close);

  app.setAddresses([
    { id: 8, is_default: false },
    { id: 6, is_default: false },
  ]);
  await app.refocus();

  assert.equal(app.current.selectedAddress, undefined);
  assert.equal(app.current.canPlaceOrder, false);
});
