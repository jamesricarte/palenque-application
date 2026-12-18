const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const loadApi = ({ result, session = true, requestError } = {}) => {
  const requests = [];
  const axios = {
    post: async (...args) => {
      requests.push(args);
      if (requestError) throw requestError;
      return { data: result ?? { status: "saved", id: 12 } };
    },
    isAxiosError: (error) => Boolean(error?.isAxiosError),
  };
  const mocks = {
    axios,
    "@/src/config/supabaseClient": {
      supabase: {
        auth: {
          getSession: async () => ({
            data: {
              session: session ? { access_token: "consumer-token" } : null,
            },
            error: null,
          }),
        },
      },
    },
    "@/src/config/supabaseConfig": {
      supabaseConfig: { url: "http://local", publishableKey: "public-key" },
    },
  };
  const filename = path.join(__dirname, "../src/services/addresses.ts");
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
    },
    { filename },
  );

  return { ...module.exports, requests };
};

const input = {
  fields: {
    street_address: "12 Market Lane",
    barangay: "Centro",
    city: "Daraga",
    province: "Albay",
    postal_code: "4501",
  },
  coordinate: { latitude: 13.15, longitude: 123.7 },
  typeId: 1,
  isDefault: true,
};

test("address saves authenticate the consumer and send explicit replacement confirmation", async () => {
  const api = loadApi();
  const saved = await api.saveConsumerAddress({
    ...input,
    addressId: 12,
    confirmedDefaultAddressId: 8,
  });

  assert.equal(saved.id, 12);
  assert.equal(
    api.requests[0][0],
    "http://local/rest/v1/rpc/save_consumer_address",
  );
  assert.equal(api.requests[0][1].requested_address_id, 12);
  assert.equal(api.requests[0][1].confirmed_default_address_id, 8);
  assert.equal(api.requests[0][1].address_data.is_default, true);
  assert.equal(api.requests[0][1].address_data.owner_id, undefined);
  assert.equal(
    api.requests[0][2].headers.Authorization,
    "Bearer consumer-token",
  );
});

test("an existing default is surfaced as a conflict for the custom confirmation modal", async () => {
  const existing = { id: 8, ...input.fields };
  const api = loadApi({
    result: { status: "default_conflict", defaultAddress: existing },
  });

  await assert.rejects(api.saveConsumerAddress(input), (error) => {
    assert.ok(error instanceof api.DefaultAddressConflictError);
    assert.equal(error.defaultAddress.id, 8);
    assert.equal(error.defaultAddress.street_address, "12 Market Lane");
    return true;
  });
  assert.equal(api.requests.length, 1);
  assert.equal(api.requests[0][1].confirmed_default_address_id, null);
});

test("signed-out consumers cannot send address saves", async () => {
  const api = loadApi({ session: false });

  await assert.rejects(api.saveConsumerAddress(input), /Sign in again/);
  assert.equal(api.requests.length, 0);
});

test("address save failures return a safe retryable message", async () => {
  const api = loadApi({
    requestError: {
      isAxiosError: true,
      response: { status: 500, data: "database internals" },
    },
  });

  await assert.rejects(api.saveConsumerAddress(input), /could not be saved/);
});
