const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const typescript = require("typescript");

const filename = path.resolve(
  __dirname,
  "../../../supabase/functions/consumer-ordering/handler.ts",
);
const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
}).outputText;
const loaded = { exports: {} };

vm.runInNewContext(source, {
  module: loaded,
  exports: loaded.exports,
  Request,
  Response,
  require: () => ({ hasAuthenticatedRole: () => true }),
});

const submit = async (payload) => {
  const calls = [];
  const handler = loaded.exports.createConsumerOrderingHandler({
    auth: { getUser: async () => ({ data: { user: { id: "buyer" } } }) },
    rpc: async (name, args) => {
      calls.push({ name, args });
      return { data: { orderId: 42, cartItemId: 7 }, error: null };
    },
  });
  const response = await handler(new Request("http://localhost", {
    method: "POST",
    headers: { authorization: "Bearer test", "content-type": "application/json" },
    body: JSON.stringify(payload),
  }));
  return { response, calls };
};

const order = {
  action: "place",
  vendorId: 2,
  fulfillment: "pickup",
  addressId: null,
  checkoutKey: "96fe60d3-aee1-4dba-862f-6aed56c7380e",
  quoteKey: "a".repeat(64),
  pickupDate: "2030-05-12",
  pickupWindow: "09:00-12:00",
};

test("pickup sends the selected schedule to the order operation", async () => {
  const { response, calls } = await submit(order);
  assert.equal(response.status, 200);
  assert.equal(calls[0].name, "place_consumer_order");
  assert.equal(calls[0].args.requested_pickup_date, order.pickupDate);
  assert.equal(calls[0].args.requested_pickup_window, order.pickupWindow);
});

test("delivery omits pickup scheduling and invalid pickup windows are rejected", async () => {
  const delivery = await submit({
    ...order,
    fulfillment: "delivery",
    addressId: 1,
    pickupDate: null,
    pickupWindow: null,
  });
  assert.equal(delivery.response.status, 200);
  assert.equal(delivery.calls[0].args.requested_pickup_window, null);

  const invalid = await submit({ ...order, pickupWindow: "invalid" });
  assert.equal(invalid.response.status, 400);
  assert.equal(invalid.calls.length, 0);
});

test("basket updates use the new response identifier", async () => {
  const { response, calls } = await submit({
    action: "update",
    basketItemId: 7,
    quantity: 2,
  });
  assert.equal(calls[0].args.requested_cart_item_id, 7);
  assert.deepEqual(await response.json(), { basketItemId: 7 });
});
