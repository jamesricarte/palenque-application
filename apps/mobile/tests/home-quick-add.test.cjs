const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const typescript = require("typescript");

const load = (filename, mocks) => {
  const module = { exports: {} };
  const source = typescript.transpileModule(
    fs.readFileSync(path.join(__dirname, "..", filename), "utf8"),
    { compilerOptions: { module: typescript.ModuleKind.CommonJS } },
  ).outputText;
  vm.runInNewContext(source, {
    module,
    Error,
    exports: module.exports,
    require: (name) => mocks[name],
  });
  return module.exports;
};
const pricing = load("src/features/app/ordering/pricing.ts", {});
const setup = (overrides = {}, queryError = null, addError = null) => {
  const calls = [];
  const product = {
    id: 7,
    name: "Tuna",
    price: 100,
    stock: 2,
    allows_portions: false,
    units: { name: "kg" },
    vendors: { vendor_status: "approved" },
    ...overrides,
  };
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: () => query,
    overrideTypes: async () => ({ data: product, error: queryError }),
  };
  const actions = load(
    "src/features/app/consumer-tabs/home/quickAddHomeProduct.ts",
    {
      "@/src/config/supabaseClient": { supabase: { from: () => query } },
      "@/src/features/app/ordering/pricing": pricing,
      "@/src/features/app/ordering/api": {
        addBasketItem: async (...args) => {
          calls.push(args);
          if (addError) throw addError;
        },
      },
    },
  );
  return { ...actions, calls };
};
test("quick add submits one whole selling unit through the basket API", async () => {
  const actions = setup();
  assert.equal(await actions.quickAddHomeProduct("7"), null);
  assert.deepEqual(actions.calls, [[7, 1, 0]]);
});
test("portion products return current product for selection without mutating basket", async () => {
  const actions = setup({ allows_portions: true, stock: 0.1 });
  const product = await actions.quickAddHomeProduct("7");
  assert.equal(product.id, 7);
  assert.equal(product.stock, 0.1);
  assert.deepEqual(actions.calls, []);
});
test("unavailable, insufficient whole-unit stock and unapproved listings never add", async () => {
  for (const overrides of [
    { stock: 0 },
    { stock: 0.5 },
    { vendors: { vendor_status: "pending" } },
  ]) {
    const actions = setup(overrides);
    await assert.rejects(
      actions.quickAddHomeProduct("7"),
      /no longer available/,
    );
    assert.equal(actions.calls.length, 0);
  }
});
test("read errors and server stock rejection remain retryable failures", async () => {
  await assert.rejects(
    setup({}, {}).quickAddHomeProduct("7"),
    /Could not load/,
  );
  await assert.rejects(
    setup({}, null, new Error("Insufficient stock")).quickAddHomeProduct("7"),
    /Insufficient stock/,
  );
});

const React = require("react");
const { act, create } = require("react-test-renderer");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test("portion sheet initializes limited stock, validates custom weight, and coalesces submissions", async () => {
  let portion;
  let root;
  let resolveAdd;
  let added = 0;
  const calls = [];
  const request = new Promise((resolve) => {
    resolveAdd = resolve;
  });
  const hooks = load(
    "src/features/app/consumer-tabs/home/hooks/modals/useHomeProductPortionSheet.ts",
    {
      react: React,
      "@/src/features/app/ordering/pricing": pricing,
      "@/src/features/app/ordering/api": {
        addBasketItem: (...args) => {
          calls.push(args);
          return request;
        },
      },
    },
  );
  const product = { id: 7, price: 100, stock: 0.1, units: { name: "kg" } };
  const Probe = () => {
    portion = hooks.useHomeProductPortionSheet(product, () => {
      added += 1;
    });
    return null;
  };
  await act(async () => {
    root = create(React.createElement(Probe));
  });
  assert.equal(portion.choice, "custom");
  assert.equal(portion.customGrams, "100");
  assert.equal(portion.price, 10);
  await act(async () => {
    portion.changeGrams("101");
  });
  assert.equal(portion.valid, false);
  await act(async () => {
    await portion.handleAdd();
  });
  assert.equal(calls.length, 0);
  await act(async () => {
    portion.changeGrams("50");
  });
  let pending;
  await act(async () => {
    pending = portion.handleAdd();
    await portion.handleAdd();
  });
  assert.equal(portion.isAdding, true);
  assert.deepEqual(calls, [[7, 1, 50]]);
  await act(async () => {
    resolveAdd();
    await pending;
  });
  assert.equal(added, 1);
  assert.equal(portion.isAdding, false);
  await act(async () => {
    root.unmount();
  });
});

test("portion failures preserve custom input for retry and reopening resets the selection", async () => {
  let portion;
  let root;
  let product = { id: 7, price: 100, stock: 1, units: { name: "kg" } };
  let attempts = 0;
  let added = 0;
  const hooks = load(
    "src/features/app/consumer-tabs/home/hooks/modals/useHomeProductPortionSheet.ts",
    {
      react: React,
      "@/src/features/app/ordering/pricing": pricing,
      "@/src/features/app/ordering/api": {
        addBasketItem: async () => {
          attempts += 1;
          if (attempts === 1) throw new Error("Insufficient stock");
        },
      },
    },
  );
  const Probe = () => {
    portion = hooks.useHomeProductPortionSheet(product, () => {
      added += 1;
    });
    return null;
  };
  await act(async () => {
    root = create(React.createElement(Probe));
  });
  await act(async () => {
    portion.selectChoice("custom");
    portion.changeGrams("150");
  });
  await act(async () => {
    await portion.handleAdd();
  });
  assert.equal(portion.addError, "Insufficient stock");
  assert.equal(portion.customGrams, "150");
  assert.equal(portion.isAdding, false);
  assert.equal(added, 0);
  await act(async () => {
    await portion.handleAdd();
  });
  assert.equal(added, 1);
  await act(async () => {
    product = null;
    root.update(React.createElement(Probe));
  });
  await act(async () => {
    product = { id: 7, price: 100, stock: 1, units: { name: "kg" } };
    root.update(React.createElement(Probe));
  });
  assert.equal(portion.choice, 500);
  assert.equal(portion.customGrams, "");
  assert.equal(portion.addError, "");
  await act(async () => {
    root.unmount();
  });
});
