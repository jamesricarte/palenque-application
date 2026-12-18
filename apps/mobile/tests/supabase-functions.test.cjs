const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const projectRoot = path.resolve(__dirname, "..");
const typescript = require(path.join(projectRoot, "node_modules/typescript"));
const axios = require(
  path.join(projectRoot, "node_modules/axios/dist/node/axios.cjs"),
);

function loadTypeScript(filename, globals) {
  const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: typescript.ModuleKind.CommonJS },
  }).outputText;
  const loadedModule = { exports: {} };

  vm.runInNewContext(
    source,
    {
      module: loadedModule,
      exports: loadedModule.exports,
      ...globals,
    },
    { filename },
  );

  return loadedModule.exports;
}

function createFunctionsClient(url, publicKey) {
  const { supabaseConfig } = loadTypeScript(
    path.join(projectRoot, "src/config/supabaseConfig.ts"),
    {
      process: {
        env: {
          EXPO_PUBLIC_SUPABASE_URL: url,
          EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publicKey,
        },
      },
    },
  );

  return loadTypeScript(
    path.join(projectRoot, "src/config/supabaseFunctions.ts"),
    {
      require(moduleName) {
        if (moduleName === "axios") return axios;
        if (moduleName === "@/src/config/supabaseConfig")
          return { supabaseConfig };

        throw new Error(`Unexpected dependency: ${moduleName}`);
      },
    },
  ).supabaseFunctions;
}

test("application Edge Functions follow the configured project", async () => {
  for (const projectUrl of [
    "http://10.0.2.2:54321/",
    "https://example-project.supabase.co/",
  ]) {
    const client = createFunctionsClient(projectUrl, "sb_publishable_test");
    const requests = [];

    client.defaults.adapter = async (request) => {
      requests.push({
        url: axios.getUri(request),
        headers: request.headers,
        method: request.method,
      });

      return {
        status: 200,
        statusText: "OK",
        headers: {},
        config: request,
        data: { success: true },
      };
    };

    await client.get("popular-vendors");
    await client.get("vendor-products", { params: { id: 1 } });

    assert.deepEqual(
      requests.map((request) => request.url),
      [
        `${projectUrl.replace(/\/+$/, "")}/functions/v1/popular-vendors`,
        `${projectUrl.replace(/\/+$/, "")}/functions/v1/vendor-products?id=1`,
      ],
    );
    requests.forEach((request) => {
      assert.equal(request.method, "get");
      assert.equal(request.headers.get("apikey"), "sb_publishable_test");
      assert.equal(request.headers.has("Authorization"), false);
    });
  }
});

test("legacy public JWT keys retain bearer authentication", () => {
  const publicKey = "eyJ.test-anonymous-key.signature";
  const client = createFunctionsClient("http://localhost:54321", publicKey);

  assert.equal(client.defaults.headers.apikey, publicKey);
  assert.equal(client.defaults.headers.Authorization, `Bearer ${publicKey}`);
});

test("missing project configuration fails with a readable error", () => {
  assert.throws(
    () => createFunctionsClient(undefined, "sb_publishable_test"),
    /Supabase URL and public API key must be configured/,
  );
  assert.throws(
    () => createFunctionsClient("http://localhost:54321", undefined),
    /Supabase URL and public API key must be configured/,
  );
});

test("Edge Functions admin client uses the injected server secret key without sending it as a bearer token", async () => {
  const environment = {
    SUPABASE_URL: "http://kong:8000",
    SUPABASE_SECRET_KEYS: JSON.stringify({ default: "runtime-secret-key" }),
    SUPABASE_SERVICE_ROLE_KEY: "legacy-service-key",
    _SUPABASE_URL: "https://stale-project.supabase.co",
    _SUPABASE_SERVICE_ROLE_KEY: "stale-service-key",
  };
  let configuredArguments;

  loadTypeScript(
    path.join(projectRoot, "../../supabase/functions/_shared/supabaseAdmin.ts"),
    {
      Headers,
      Request,
      fetch: (...arguments_) => globalThis.fetch(...arguments_),
      Deno: { env: { get: (name) => environment[name] } },
      require() {
        return {
          createClient(...arguments) {
            configuredArguments = arguments;

            return {};
          },
        };
      },
    },
  );

  assert.deepEqual(JSON.parse(JSON.stringify(configuredArguments)), [
    "http://kong:8000",
    "runtime-secret-key",
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: {},
    },
  ]);

  const originalFetch = globalThis.fetch;
  const fetchRequests = [];
  globalThis.fetch = async (input, init) => {
    fetchRequests.push({ input, init });
    return new Response(null, { status: 204 });
  };

  try {
    await configuredArguments[2].global.fetch("https://project.supabase.co/rest/v1/probe", {
      headers: {
        apikey: "runtime-secret-key",
        Authorization: "Bearer runtime-secret-key",
      },
    });
    await configuredArguments[2].global.fetch("https://project.supabase.co/auth/v1/user", {
      headers: {
        apikey: "runtime-secret-key",
        Authorization: "Bearer user-access-token",
      },
    });

    assert.equal(new Headers(fetchRequests[0].init.headers).get("apikey"), "runtime-secret-key");
    assert.equal(new Headers(fetchRequests[0].init.headers).has("Authorization"), false);
    assert.equal(
      new Headers(fetchRequests[1].init.headers).get("Authorization"),
      "Bearer user-access-token",
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Edge Functions admin client refuses the legacy service role key", () => {
  assert.throws(() => {
    loadTypeScript(
      path.join(projectRoot, "../../supabase/functions/_shared/supabaseAdmin.ts"),
      {
        Deno: {
          env: {
            get: (name) =>
              ({
                SUPABASE_URL: "http://kong:8000",
                SUPABASE_SERVICE_ROLE_KEY: "legacy-service-key",
              })[name],
          },
        },
        require() {
          return { createClient() {} };
        },
      },
    );
  }, /Supabase secret keys are missing/);
});

test("the Supabase REST client sends its secret key only in the apikey header", async () => {
  const originalFetch = globalThis.fetch;
  const runtimeSecretKey = "runtime-secret-key";
  let requestHeaders;
  globalThis.fetch = async (_input, init) => {
    requestHeaders = new Headers(init.headers);

    return new Response(JSON.stringify([{ id: 1 }]), {
      status: 200,
      headers: {
        "content-range": "0-0/*",
        "content-type": "application/json",
      },
    });
  };

  try {
    const { supabaseAdmin } = loadTypeScript(
      path.join(projectRoot, "../../supabase/functions/_shared/supabaseAdmin.ts"),
      {
        Headers,
        Request,
        fetch: (...arguments_) => globalThis.fetch(...arguments_),
        Deno: {
          env: {
            get: (name) =>
              ({
                SUPABASE_URL: "https://project.supabase.co",
                SUPABASE_SECRET_KEYS: JSON.stringify({
                  default: runtimeSecretKey,
                }),
              })[name],
          },
        },
        require(moduleName) {
          assert.equal(moduleName, "npm:@supabase/supabase-js@2.120.1");

          return require("@supabase/supabase-js");
        },
      },
    );

    const { error } = await supabaseAdmin.from("probe").select("id");

    assert.equal(error, null);
    assert.equal(requestHeaders.get("apikey"), runtimeSecretKey);
    assert.equal(requestHeaders.has("Authorization"), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
