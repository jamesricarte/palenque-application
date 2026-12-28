const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const typescript = require("typescript");

const { outputText } = typescript.transpileModule(
  readFileSync(path.resolve(__dirname, "../src/config/riderApi.ts"), "utf8"),
  {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  },
);

const savedSession = { access_token: "saved", user: { id: "rider" } };
const renewedSession = { ...savedSession, access_token: "renewed" };
const failure = (status, data) =>
  Object.assign(new Error("Request failed"), {
    isAxiosError: true,
    response: { status, data },
  });
const unauthorized = () => {
  throw failure(401, { error: "Please sign in" });
};

function createHarness({
  post = unauthorized,
  checkUser = async () => {},
  refresh = async () => ({ data: { session: renewedSession }, error: null }),
} = {}) {
  let session = savedSession;
  let refreshes = 0;
  const requests = [];
  const signOutScopes = [];
  const setSession = (next) => {
    session = next;
  };
  const modules = {
    axios: {
      isAxiosError: (error) => error?.isAxiosError === true,
      async post(_url, data, options) {
        const token = options.headers.Authorization;

        requests.push({ data, token, signal: options.signal });
        return post(token, setSession);
      },
      async get(_url, options) {
        return checkUser(options.headers.Authorization, setSession);
      },
    },
    "@supabase/supabase-js": require("@supabase/supabase-js"),
    "@/src/config/supabaseClient": {
      supabase: {
        auth: {
          getSession: async () => ({ data: { session }, error: null }),
          async refreshSession() {
            refreshes += 1;
            const result = await refresh();

            if (result.data.session) session = result.data.session;
            return result;
          },
          async signOut({ scope }) {
            signOutScopes.push(scope);
            session = null;
            return { error: null };
          },
        },
      },
    },
    "@/src/config/supabaseConfig": {
      supabaseConfig: { url: "https://example.test", publishableKey: "public" },
    },
  };
  const exports = {};

  vm.runInNewContext(outputText, {
    exports,
    require: (specifier) => {
      assert.ok(Object.hasOwn(modules, specifier), specifier);
      return modules[specifier];
    },
  });

  return { ...exports, requests, signOutScopes, refreshes: () => refreshes };
}

test("replays an unauthorized rider action once with the refreshed token", async () => {
  const rider = { id: "rider" };
  const harness = createHarness({
    post: (token) => {
      if (token === "Bearer saved") unauthorized();
      return { data: rider };
    },
  });

  assert.equal(await harness.riderApi("accept", { deliveryId: 5 }), rider);
  assert.deepEqual(
    harness.requests.map(({ token, data }) => [token, data.action, data.deliveryId]),
    [
      ["Bearer saved", "accept", 5],
      ["Bearer renewed", "accept", 5],
    ],
  );
  assert.equal(harness.refreshes(), 1);
});

test("clears a rejected stored session even when Supabase kept it after refresh", async () => {
  const harness = createHarness({
    refresh: async () => ({
      data: { session: null },
      error: Object.assign(new Error("Refresh token not found"), {
        code: "refresh_token_not_found",
      }),
    }),
  });

  await assert.rejects(harness.riderApi("list"), /Refresh token not found/);
  assert.deepEqual(harness.signOutScopes, ["local"]);
  assert.equal(harness.requests.length, 1);
});

test("keeps a stored session on a transient refresh error", async () => {
  const harness = createHarness({
    refresh: async () => ({
      data: { session: null },
      error: new Error("Network request failed"),
    }),
  });

  await assert.rejects(harness.riderApi("list"), /Network request failed/);
  assert.deepEqual(harness.signOutScopes, []);
});

test("clears the renewed session only if Supabase Auth also rejects it", async () => {
  const harness = createHarness({
    checkUser: (token) => {
      assert.equal(token, "Bearer renewed");
      throw failure(403, { error_code: "session_not_found" });
    },
  });

  await assert.rejects(harness.riderApi("list"), /Please sign in again/);
  assert.deepEqual(harness.signOutScopes, ["local"]);
  assert.equal(harness.requests.length, 2);
});

test("preserves the session when the Edge Function and Auth both fail temporarily", async () => {
  const harness = createHarness({
    checkUser: () => {
      throw failure(503, { error: "Service unavailable" });
    },
  });

  await assert.rejects(harness.riderApi("list"), /Unable to verify your session/);
  assert.deepEqual(harness.signOutScopes, []);
});

test("a delayed unauthorized response cannot retry or sign out another account", async () => {
  const harness = createHarness({
    post: (_token, setSession) => {
      setSession({ access_token: "new", user: { id: "other-rider" } });
      unauthorized();
    },
  });

  await assert.rejects(harness.riderApi("list"), /Your session changed/);
  assert.deepEqual(harness.signOutScopes, []);
  assert.equal(harness.refreshes(), 0);
  assert.equal(harness.requests.length, 1);
});

test("a cancelled filtered list request does not refresh authentication", async () => {
  const controller = new AbortController();
  const harness = createHarness({
    post: () => {
      controller.abort();
      unauthorized();
    },
  });

  await assert.rejects(
    harness.riderApi(
      "list",
      { status: "assigned", beforeId: 21 },
      {
        accountId: "rider",
        signal: controller.signal,
      },
    ),
    /Please sign in/,
  );
  assert.equal(harness.requests[0].signal, controller.signal);
  assert.equal(harness.refreshes(), 0);
});

test("never fetches or caches a delivery page for a different signed-in account", async () => {
  const harness = createHarness();

  await assert.rejects(
    harness.riderApi(
      "list",
      { beforeId: null },
      { accountId: "different-rider" },
    ),
    /Your session changed/,
  );
  assert.equal(harness.requests.length, 0);
});

test("a delayed Auth rejection cannot sign out a newer token", async () => {
  const harness = createHarness({
    checkUser: (_token, setSession) => {
      setSession({ ...savedSession, access_token: "newer" });
      throw failure(403, { error_code: "bad_jwt" });
    },
  });

  await assert.rejects(harness.riderApi("list"), /Please sign in again/);
  assert.deepEqual(harness.signOutScopes, []);
});

test("passes through a rider role failure without refreshing auth", async () => {
  const harness = createHarness({
    post: () => {
      throw failure(403, { error: "Rider account required" });
    },
  });

  await assert.rejects(harness.riderApi("list"), {
    message: "Rider account required",
    status: 403,
  });
  assert.deepEqual(harness.signOutScopes, []);
  assert.equal(harness.refreshes(), 0);
});

test("validates the exact saved bearer and its owner with Supabase Auth", async () => {
  const harness = createHarness({
    checkUser: async (token) => {
      assert.equal(token, "Bearer saved");
      return { data: { id: "rider" } };
    },
  });

  assert.equal(await harness.validateRiderSession(savedSession), true);
  assert.equal(
    await harness.validateRiderSession({
      ...savedSession,
      user: { id: "different-rider" },
    }),
    false,
  );
  assert.deepEqual(harness.requests, []);
});

test("treats a revoked Supabase Auth session as invalid before rider requests", async () => {
  const harness = createHarness({
    checkUser: async () => {
      throw failure(403, { error_code: "session_not_found" });
    },
  });

  assert.equal(await harness.validateRiderSession(savedSession), false);
  assert.equal(await harness.signOutRejectedSession(savedSession), true);
  assert.deepEqual(harness.signOutScopes, ["local"]);
  assert.deepEqual(harness.requests, []);
});

test("treats a temporary Auth outage as retryable without clearing credentials", async () => {
  const harness = createHarness({
    checkUser: async () => {
      throw failure(503, { code: "unexpected_failure" });
    },
  });

  await assert.rejects(
    harness.validateRiderSession(savedSession),
    /Unable to verify your session/,
  );
  assert.deepEqual(harness.signOutScopes, []);
  assert.deepEqual(harness.requests, []);
});
