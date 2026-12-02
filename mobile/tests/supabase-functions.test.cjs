const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const projectRoot = path.resolve(__dirname, "..");
const typescript = require(path.join(projectRoot, "node_modules/typescript"));
const axios = require(path.join(projectRoot, "node_modules/axios/dist/node/axios.cjs"));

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

    return loadTypeScript(path.join(projectRoot, "src/config/supabaseFunctions.ts"), {
        require(moduleName) {
            if (moduleName === "axios") return axios;
            if (moduleName === "@/src/config/supabaseConfig") return { supabaseConfig };

            throw new Error(`Unexpected dependency: ${moduleName}`);
        },
    }).supabaseFunctions;
}

test("generation, verification and resend follow the configured project", async () => {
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
                body: JSON.parse(request.data),
            });

            return {
                status: 200,
                statusText: "OK",
                headers: {},
                config: request,
                data: { success: true },
            };
        };

        await client.post("generate-otp", { phone: "+639123456789" });
        await client.post("verify-otp", { phone: "+639123456789", otp: "123456" });
        await client.post("generate-otp", { phone: "+639123456789" });

        assert.deepEqual(
            requests.map((request) => request.url),
            [
                `${projectUrl.replace(/\/+$/, "")}/functions/v1/generate-otp`,
                `${projectUrl.replace(/\/+$/, "")}/functions/v1/verify-otp`,
                `${projectUrl.replace(/\/+$/, "")}/functions/v1/generate-otp`,
            ],
        );
        assert.equal(requests[1].body.otp, "123456");
        requests.forEach((request) => {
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

test("Edge Functions admin client uses credentials injected for its running project", () => {
    const environment = {
        SUPABASE_URL: "http://kong:8000",
        SUPABASE_SERVICE_ROLE_KEY: "runtime-service-key",
        _SUPABASE_URL: "https://stale-project.supabase.co",
        _SUPABASE_SERVICE_ROLE_KEY: "stale-service-key",
    };
    let configuredArguments;

    loadTypeScript(
        path.join(projectRoot, "../supabase/functions/_shared/supabaseAdmin.ts"),
        {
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

    assert.deepEqual(configuredArguments, ["http://kong:8000", "runtime-service-key"]);
});
