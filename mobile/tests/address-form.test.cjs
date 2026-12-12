const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const ts = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((fulfilled, failed) => {
    resolve = fulfilled;
    reject = failed;
  });
  return { promise, resolve, reject };
};

const resolvedAddress = (street = "14 Market Road", latitude = 13.15) => ({
  location: { latitude, longitude: 123.75 },
  address: {
    street_address: street,
    barangay: "Centro",
    city: "Daraga",
    province: "Albay",
    postal_code: "4501",
  },
  formattedAddress: street + ", Daraga",
});

const createForm = async ({
  addressId,
  savedAddress,
  defaultAddress,
  saveAddress,
  resolvePlace,
  reverse,
  gps,
  search,
} = {}) => {
  const requests = [];
  const writes = [];
  const saveRequests = [];
  const filters = [];
  const navigation = [];
  const types = [{ id: 1, code: "home", display_name: "Home" }];
  class AddressLocationError extends Error {
    constructor(message, unavailable = false) {
      super(message);
      this.unavailable = unavailable;
    }
  }
  class DefaultAddressConflictError extends Error {
    constructor(address) {
      super("Default address confirmation required");
      this.defaultAddress = address;
    }
  }
  let current;
  let root;
  const mocks = {
    react: React,
    "expo-crypto": { randomUUID: () => "session-token" },
    "expo-location": {
      Accuracy: { Balanced: 3 },
      requestForegroundPermissionsAsync: async () => ({ granted: true }),
      getCurrentPositionAsync:
        gps ??
        (async () => ({ coords: { latitude: 13.14, longitude: 123.7 } })),
    },
    "expo-router": {
      router: { canGoBack: () => true, back: () => navigation.push("back") },
    },
    "react-native": { Keyboard: { dismiss: () => {} } },
    "@/src/config/googleMaps": { googleMapsConfigured: true },
    "@/src/hooks/useAuth": {
      useAuth: () => ({ isLoading: false, session: { user: { id: "buyer" } } }),
    },
    "@/src/config/supabaseClient": {
      supabase: {
        from: (table) => {
          let payload;
          let operation;
          const query = {
            select: () => query,
            in: () => query,
            order: async () => ({ data: types, error: null }),
            eq: (field, value) => {
              filters.push([field, value]);
              return query;
            },
            maybeSingle: async () => ({
              data: savedAddress
                ? { is_default: false, ...savedAddress }
                : null,
              error: null,
            }),
            insert: (value) => {
              payload = value;
              operation = "insert";
              return query;
            },
            update: (value) => {
              payload = value;
              operation = "update";
              return query;
            },
            single: async () => {
              writes.push({ table, operation, payload });
              return { data: { id: 8 }, error: null };
            },
          };
          return query;
        },
      },
    },
    "@/src/services/addresses": {
      DefaultAddressConflictError,
      saveConsumerAddress: async (input) => {
        saveRequests.push(input);
        if (saveAddress) await saveAddress(input, DefaultAddressConflictError);
        if (
          input.isDefault &&
          defaultAddress &&
          defaultAddress.id !== input.addressId &&
          defaultAddress.id !== input.confirmedDefaultAddressId
        )
          throw new DefaultAddressConflictError(defaultAddress);
        writes.push({
          operation: input.addressId ? "update" : "insert",
          payload: {
            ...input.fields,
            owner_id: "buyer",
            address_type_id: input.typeId,
            coordinates: input.coordinate ?? {},
            is_default: input.isDefault,
          },
        });
        return { id: input.addressId ?? 8 };
      },
    },
    "@/src/features/app/checkout/address": {
      formatAddress: (fields) => fields.street_address,
    },
    "@/src/features/app/addresses/locationApi": {
      AddressLocationError,
      searchAddressLocations: async (input) => {
        requests.push(input);
        return search
          ? search(input)
          : { suggestions: [{ placeId: "place-one", description: input }] };
      },
      resolveAddressLocation: resolvePlace ?? (async () => resolvedAddress()),
      reverseAddressLocation: reverse ?? (async () => resolvedAddress()),
    },
  };
  const filename = path.join(
    __dirname,
    "../src/features/app/addresses/useAddressForm.ts",
  );
  const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(
    source,
    {
      module,
      exports: module.exports,
      require: (name) => {
        assert.ok(mocks[name], name);
        return mocks[name];
      },
      setTimeout,
      clearTimeout,
      console,
    },
    { filename },
  );
  const App = () => {
    current = module.exports.useAddressForm(addressId);
    return null;
  };
  await renderer.act(async () => {
    root = renderer.create(React.createElement(App));
  });
  return {
    get current() {
      return current;
    },
    requests,
    writes,
    saveRequests,
    filters,
    navigation,
    AddressLocationError,
    act: (callback) => renderer.act(async () => callback()),
    unmount: () => renderer.act(async () => root.unmount()),
    pause: () =>
      renderer.act(
        async () => new Promise((resolve) => setTimeout(resolve, 440)),
      ),
  };
};

test("address search waits for typing to pause and submission never selects a result", async () => {
  const form = await createForm();
  await form.act(() => form.current.setQuery("Market"));
  await form.act(() => form.current.setQuery("Market Road"));
  assert.equal(form.requests.length, 0);
  await form.pause();
  assert.deepEqual(form.requests, ["Market Road"]);
  assert.equal(form.current.coordinate, null);
  await form.act(() => form.current.submitSearch());
  await form.pause();
  assert.deepEqual(form.requests, ["Market Road", "Market Road"]);
  assert.equal(form.current.coordinate, null);
  await form.act(() =>
    form.current.chooseSuggestion(form.current.suggestions[0]),
  );
  assert.equal(form.current.coordinate.latitude, 13.15);
  assert.equal(form.current.canSave, true);
  await form.act(() => form.current.save());
  assert.equal(form.writes[0].payload.owner_id, "buyer");
  assert.equal(form.writes[0].payload.address_type_id, 1);
  assert.equal(form.writes[0].payload.coordinates.latitude, 13.15);
  assert.deepEqual(form.navigation, ["back"]);
  await form.unmount();
});

test("editing a legacy address requires a change and preserves the existing default flag", async () => {
  const form = await createForm({
    addressId: 8,
    savedAddress: {
      ...resolvedAddress().address,
      coordinates: {},
      address_type_id: 1,
    },
  });
  assert.equal(form.current.canSave, false);
  await form.act(() =>
    form.current.setField("street_address", "16 Market Road"),
  );
  assert.equal(form.current.canSave, true);
  await form.act(() => form.current.save());
  assert.equal(form.writes[0].operation, "update");
  assert.equal(form.writes[0].payload.street_address, "16 Market Road");
  assert.equal(form.writes[0].payload.is_default, false);
  assert.ok(
    form.filters.some(
      ([field, value]) => field === "owner_id" && value === "buyer",
    ),
  );
  assert.ok(
    form.filters.some(([field, value]) => field === "id" && value === 8),
  );
  await form.unmount();
});

test("an older place lookup cannot overwrite a newer selected location", async () => {
  const earlier = deferred();
  const later = deferred();
  const form = await createForm({
    resolvePlace: (placeId) =>
      placeId === "first" ? earlier.promise : later.promise,
  });
  await form.act(() => form.current.chooseSuggestion({ placeId: "first" }));
  assert.equal(form.current.canSave, false);
  await form.act(() => form.current.chooseSuggestion({ placeId: "second" }));
  await form.act(() => later.resolve(resolvedAddress("New address", 13.2)));
  await form.act(() => earlier.resolve(resolvedAddress("Old address", 13.1)));
  assert.equal(form.current.fields.street_address, "New address");
  assert.equal(form.current.coordinate.latitude, 13.2);
  await form.unmount();
});

test("a pending device location cannot replace a manually selected map pin", async () => {
  const gps = deferred();
  const form = await createForm({ gps: () => gps.promise });
  await form.act(() => {
    void form.current.useCurrentLocation();
  });
  assert.equal(form.current.locating, true);
  await form.act(() =>
    form.current.selectCoordinate({ latitude: 13.2, longitude: 123.8 }),
  );
  assert.equal(form.current.locating, false);
  assert.equal(form.current.canSave, true);
  await form.act(() =>
    gps.resolve({ coords: { latitude: 14, longitude: 124 } }),
  );
  assert.equal(form.current.coordinate.latitude, 13.15);
  await form.unmount();
});

test("provider errors hide the map and leave unresolved locations unsaveable", async () => {
  let rejectLookup;
  const lookup = new Promise((resolve, reject) => {
    rejectLookup = reject;
  });
  const form = await createForm({ reverse: () => lookup });
  await form.act(() =>
    form.current.selectCoordinate({ latitude: 13.2, longitude: 123.8 }),
  );
  await form.act(() =>
    rejectLookup(
      new form.AddressLocationError("Address lookup is unavailable.", true),
    ),
  );
  assert.equal(form.current.mapAvailable, false);
  assert.equal(form.current.canSave, false);
  await form.unmount();
});

test("editing only the default preference is a change and existing defaults start selected", async () => {
  const form = await createForm({
    addressId: 8,
    savedAddress: {
      ...resolvedAddress().address,
      coordinates: resolvedAddress().location,
      address_type_id: 1,
      is_default: true,
    },
  });
  assert.equal(form.current.isDefault, true);
  assert.equal(form.current.canSave, false);
  await form.act(() => form.current.setIsDefault(false));
  assert.equal(form.current.canSave, true);
  await form.act(() => form.current.setIsDefault(true));
  assert.equal(form.current.canSave, false);
  await form.act(() => form.current.setIsDefault(false));
  await form.act(() => form.current.save());
  assert.equal(form.writes[0].payload.is_default, false);
  await form.unmount();
});

test("adding a default prompts before replacement and cancellation keeps the form without saving", async () => {
  const form = await createForm({
    defaultAddress: { id: 4, ...resolvedAddress("Old default").address },
  });
  await form.act(() => form.current.chooseSuggestion({ placeId: "place-one" }));
  await form.act(() => form.current.setIsDefault(true));
  await form.act(() => form.current.save());
  assert.equal(form.current.defaultConfirmation.id, 4);
  assert.equal(form.current.defaultConfirmation.label, "Old default");
  assert.equal(form.writes.length, 0);
  assert.deepEqual(form.navigation, []);
  await form.act(() => form.current.setIsDefault(false));
  assert.equal(form.current.isDefault, true);
  await form.act(() => form.current.cancelDefault());
  assert.equal(form.current.defaultConfirmation, null);
  assert.equal(form.current.isDefault, true);
  assert.equal(form.current.fields.street_address, "14 Market Road");
  assert.equal(form.writes.length, 0);
  await form.unmount();
});

test("confirming a replacement sends the displayed default ID and blocks duplicate submissions", async () => {
  const completion = deferred();
  const form = await createForm({
    addressId: 8,
    savedAddress: {
      ...resolvedAddress().address,
      coordinates: resolvedAddress().location,
      address_type_id: 1,
      is_default: false,
    },
    defaultAddress: { id: 4, ...resolvedAddress("Old default").address },
    saveAddress: async (input) => {
      if (input.confirmedDefaultAddressId) await completion.promise;
    },
  });
  await form.act(() => form.current.setIsDefault(true));
  await form.act(() => form.current.save());
  await form.act(() => {
    void form.current.confirmDefault();
    void form.current.confirmDefault();
  });
  assert.equal(form.current.saving, true);
  assert.equal(form.saveRequests.length, 2);
  assert.equal(form.saveRequests[1].confirmedDefaultAddressId, 4);
  await form.act(() => form.current.cancelDefault());
  assert.equal(form.current.defaultConfirmation.id, 4);
  await form.act(() => completion.resolve());
  assert.equal(form.writes.length, 1);
  assert.equal(form.writes[0].payload.is_default, true);
  assert.deepEqual(form.navigation, ["back"]);
  await form.unmount();
});

test("a concurrent default change requires confirmation of the new default", async () => {
  const oldDefault = { id: 4, ...resolvedAddress("Old default").address };
  const newDefault = { id: 5, ...resolvedAddress("New default").address };
  const form = await createForm({
    saveAddress: async (input, ConflictError) => {
      if (!input.confirmedDefaultAddressId) throw new ConflictError(oldDefault);
      if (input.confirmedDefaultAddressId === oldDefault.id)
        throw new ConflictError(newDefault);
    },
  });
  await form.act(() => form.current.chooseSuggestion({ placeId: "place-one" }));
  await form.act(() => form.current.setIsDefault(true));
  await form.act(() => form.current.save());
  await form.act(() => form.current.confirmDefault());
  assert.equal(form.current.defaultConfirmation.id, 5);
  assert.equal(form.writes.length, 0);
  await form.act(() => form.current.confirmDefault());
  assert.equal(form.writes.length, 1);
  assert.deepEqual(form.navigation, ["back"]);
  await form.unmount();
});
