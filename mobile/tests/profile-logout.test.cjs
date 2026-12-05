const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const typescript = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

async function createHarness() {
  let current;
  let finishLogout;
  let failLogout;
  let logoutCalls = 0;
  const messages = [];
  const pushes = [];
  const logout = new Promise((resolve, reject) => {
    finishLogout = resolve;
    failLogout = reject;
  });
  let auth = {
    session: { user: { id: "consumer-one" } },
    user: { first_name: "Maria", last_name: "Santos" },
    isLoading: false,
    logout() {
      logoutCalls += 1;
      return logout;
    },
  };
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: async () => ({ data: { status: "approved" }, error: null }),
  };
  const filename = path.join(
    __dirname,
    "../src/features/app/consumer-tabs/profile/useProfile.ts",
  );
  const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
    },
  }).outputText;
  const loaded = { exports: {} };

  vm.runInNewContext(
    source,
    {
      module: loaded,
      exports: loaded.exports,
      console,
      require(moduleName) {
        if (moduleName === "react") return React;
        if (moduleName === "@/src/hooks/useAuth")
          return { useAuth: () => auth };
        if (moduleName === "@/src/hooks/useSnackbar")
          return {
            useSnackbar: () => ({
              showSnackbar: (message) => messages.push(message),
            }),
          };
        if (moduleName === "expo-router")
          return {
            useNavigation: () => ({}),
            useRouter: () => ({ push: (route) => pushes.push(route) }),
          };
        if (moduleName === "@/src/config/supabaseClient")
          return { supabase: { from: () => query } };
        if (moduleName === "@/src/utils/switchAccountMode")
          return { switchAccountMode() {} };
        throw new Error(`Unexpected dependency: ${moduleName}`);
      },
    },
    { filename },
  );

  function Probe() {
    current = loaded.exports.useProfile();
    return React.createElement("profile", null, current.userName);
  }

  let rendered;

  await renderer.act(async () => {
    rendered = renderer.create(React.createElement(Probe));
  });

  return {
    get current() {
      return current;
    },
    get logoutCalls() {
      return logoutCalls;
    },
    messages,
    pushes,
    async changeAuth(update) {
      auth = { ...auth, ...update };
      await renderer.act(async () => {
        rendered.update(React.createElement(Probe));
      });
    },
    async beginLogout() {
      let pending;
      await renderer.act(async () => {
        pending = current.onPressLogout();
      });
      return { pending };
    },
    async finish(pending) {
      await renderer.act(async () => {
        finishLogout();
        await pending;
      });
    },
    async fail(pending) {
      await renderer.act(async () => {
        failLogout(new Error("Offline"));
        await pending;
      });
    },
    async unmount() {
      await renderer.act(async () => rendered.unmount());
    },
  };
}

test("profile snapshots account details through context clearing until unmount", async () => {
  const harness = await createHarness();

  try {
    assert.equal(harness.current.loading, false);
    assert.equal(harness.current.hasApprovedVendorApplication, true);
    const operation = await harness.beginLogout();
    await harness.beginLogout();
    assert.equal(harness.logoutCalls, 1);
    assert.equal(harness.current.loggingOut, true);
    await harness.changeAuth({ session: null, user: null, isLoading: true });
    assert.equal(harness.current.userName, "Maria Santos");
    assert.equal(harness.current.hasApprovedVendorApplication, true);
    assert.equal(harness.current.loading, false);
    harness.current.onPressViewProfile();
    assert.deepEqual(harness.pushes, []);
    await harness.finish(operation.pending);
    assert.equal(harness.current.userName, "Maria Santos");
    assert.equal(harness.current.loggingOut, true);
    assert.deepEqual(harness.messages, []);
  } finally {
    await harness.unmount();
  }
});

test("failed logout drops the snapshot and resumes live auth details with a snackbar", async () => {
  const harness = await createHarness();

  try {
    const operation = await harness.beginLogout();
    await harness.changeAuth({
      user: { first_name: "Jose", last_name: "Reyes" },
    });
    assert.equal(harness.current.userName, "Maria Santos");
    await harness.fail(operation.pending);
    assert.equal(harness.current.userName, "Jose Reyes");
    assert.equal(harness.current.loggingOut, false);
    assert.equal(harness.current.loading, false);
    assert.deepEqual(harness.messages, ["Couldn't log out. Please try again."]);
    harness.current.onPressViewProfile();
    assert.deepEqual(harness.pushes, ["/(app)/profile-details"]);
  } finally {
    await harness.unmount();
  }
});

test("unmount during logout releases the screen without showing a late failure", async () => {
  const harness = await createHarness();
  const operation = await harness.beginLogout();

  await harness.unmount();
  await harness.fail(operation.pending);
  assert.deepEqual(harness.messages, []);
});
