const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const { act, create } = require("react-test-renderer");
const typescript = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const filename = path.join(__dirname, "../src/hooks/usePullToRefresh.ts");
const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: typescript.ModuleKind.CommonJS },
}).outputText;
const hookModule = { exports: {} };

vm.runInNewContext(source, {
  module: hookModule,
  exports: hookModule.exports,
  require,
});

const mountRefresh = async (testContext, load, enabled = true) => {
  let refresh;
  let root;

  const Probe = () => {
    refresh = hookModule.exports.usePullToRefresh(load, enabled);
    return null;
  };

  await act(async () => {
    root = create(React.createElement(Probe));
  });

  testContext.after(() => act(async () => root.unmount()));

  return () => refresh;
};

test("pull-to-refresh stays active through the request and coalesces repeated pulls", async (testContext) => {
  const request = Promise.withResolvers();
  let calls = 0;
  const refresh = await mountRefresh(testContext, () => {
    calls += 1;
    return request.promise;
  });
  let inFlight;

  await act(async () => {
    inFlight = refresh().handleRefresh();
    await refresh().handleRefresh();
  });

  assert.equal(calls, 1);
  assert.equal(refresh().refreshing, true);

  await act(async () => {
    request.resolve();
    await inFlight;
  });

  assert.equal(refresh().refreshing, false);
});

test("pull-to-refresh becomes available again after a failed request", async (testContext) => {
  let calls = 0;
  const refresh = await mountRefresh(testContext, async () => {
    calls += 1;

    if (calls === 1) throw new Error("Request failed");
  });

  await act(async () => {
    await assert.rejects(refresh().handleRefresh(), /Request failed/);
  });

  assert.equal(refresh().refreshing, false);

  await act(async () => {
    await refresh().handleRefresh();
  });

  assert.equal(calls, 2);
  assert.equal(refresh().refreshing, false);
});

test("disabled pull-to-refresh does not start a request", async (testContext) => {
  const refresh = await mountRefresh(
    testContext,
    async () => assert.fail("Unexpected refresh"),
    false,
  );

  await act(async () => {
    await refresh().handleRefresh();
  });

  assert.equal(refresh().refreshing, false);
});
