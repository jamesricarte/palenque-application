const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const projectRoot = path.resolve(__dirname, "..");
const typescript = require(path.join(projectRoot, "node_modules/typescript"));

function loadTypeScript(relativePath, mocks = {}) {
    const filename = path.join(projectRoot, relativePath);
    const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
        compilerOptions: { module: typescript.ModuleKind.CommonJS },
    }).outputText;
    const loadedModule = { exports: {} };

    vm.runInNewContext(
        source,
        {
            module: loadedModule,
            exports: loadedModule.exports,
            process,
            console: { error() {} },
            setTimeout,
            clearInterval,
            require(moduleName) {
                if (Object.hasOwn(mocks, moduleName)) return mocks[moduleName];

                return require(require.resolve(moduleName, { paths: [projectRoot] }));
            },
        },
        { filename },
    );

    return loadedModule.exports;
}

const { getErrorMessage } = loadTypeScript("src/utils/getErrorMessage.ts");

test("gateway message and hint objects become displayable message strings", () => {
    const failure = {
        response: {
            data: { message: "Invalid API key", hint: "Check the project key." },
        },
        message: "Request failed with status code 401",
    };

    assert.equal(getErrorMessage(failure), "Invalid API key");
});

test("function error strings take priority over Axios transport messages", () => {
    assert.equal(
        getErrorMessage({
            response: { data: { error: "OTP expired" } },
            message: "HTTP 400",
        }),
        "OTP expired",
    );
});

test("nested function errors and string response bodies are displayable", () => {
    assert.equal(
        getErrorMessage({
            response: { data: { error: { message: "Invalid phone" } } },
        }),
        "Invalid phone",
    );
    assert.equal(
        getErrorMessage({ response: { data: "Service unavailable" } }),
        "Service unavailable",
    );
});

test("validation and network errors preserve their readable message", () => {
    assert.equal(
        getErrorMessage(new Error("The phone number should not be empty.")),
        "The phone number should not be empty.",
    );
    assert.equal(getErrorMessage({ message: "Network Error" }), "Network Error");
    assert.equal(getErrorMessage("Request failed"), "Request failed");
});

test("unknown or empty errors never return objects to React", () => {
    const failures = [
        null,
        undefined,
        {},
        [],
        42,
        true,
        "",
        "  ",
        { response: { data: { hint: "No message" } } },
        { message: {} },
    ];

    failures.forEach((failure) => {
        assert.equal(getErrorMessage(failure), "Unknown error");
    });

    assert.equal(getErrorMessage({}, "Please try again."), "Please try again.");
});

const React = require(path.join(projectRoot, "node_modules/react"));
const renderer = require(path.join(projectRoot, "node_modules/react-test-renderer"));

global.IS_REACT_ACT_ENVIRONMENT = true;

async function renderHook(hook) {
    let current;
    let rendered;

    function Probe() {
        current = hook();

        return React.createElement("error", null, current.error);
    }

    await renderer.act(async () => {
        rendered = renderer.create(React.createElement(Probe));
    });

    return {
        get current() {
            return current;
        },
        get rendered() {
            return rendered;
        },
        async unmount() {
            await renderer.act(async () => rendered.unmount());
        },
    };
}

function loadAuthHook(relativePath) {
    const query = {
        select() {
            return query;
        },
        eq() {
            return query;
        },
        async maybeSingle() {
            return { data: null, error: null };
        },
    };
    const functions = {
        async post() {
            throw {
                response: {
                    data: {
                        message: "Invalid API key",
                        hint: "Check project credentials.",
                    },
                },
                message: "Request failed with status code 401",
            };
        },
    };

    return loadTypeScript(relativePath, {
        react: { ...React, useEffect() {} },
        axios: functions,
        "expo-router": {
            router: { push() {} },
            useRouter: () => ({ push() {}, back() {} }),
            useLocalSearchParams: () => ({ phone: "+639123456789" }),
        },
        "@/src/config/supabaseClient": { supabase: { from: () => query } },
        "@/src/config/supabaseFunctions": { supabaseFunctions: functions },
        "@/src/utils/getErrorMessage": { getErrorMessage },
    });
}

test("registration renders gateway errors as text and exits loading", async () => {
    const { useRegister } = loadAuthHook("src/features/auth/useRegister.ts");
    const hook = await renderHook(useRegister);

    try {
        await renderer.act(async () => hook.current.setPhone("9123456789"));
        await renderer.act(async () => hook.current.signUpWithPhone());

        assert.equal(hook.current.error, "Invalid API key");
        assert.equal(hook.current.loading, false);
        assert.equal(hook.rendered.toJSON().children[0], "Invalid API key");
    } finally {
        await hook.unmount();
    }
});

test("verification and resend render gateway errors as text and exit loading", async () => {
    const { useVerifyNumber } = loadAuthHook("src/features/auth/useVerifyNumber.ts");
    const hook = await renderHook(useVerifyNumber);

    try {
        await renderer.act(async () => {
            ["1", "2", "3", "4", "5", "6"].forEach((digit, index) =>
                hook.current.handleChange(index, digit),
            );
        });
        await renderer.act(async () => hook.current.handleVerify());

        assert.equal(hook.current.error, "Invalid API key");
        assert.equal(hook.current.loading, false);
        assert.equal(hook.rendered.toJSON().children[0], "Invalid API key");

        await renderer.act(async () => hook.current.handleResend());

        assert.equal(hook.current.error, "Invalid API key");
        assert.equal(hook.current.loading, false);
        assert.equal(hook.rendered.toJSON().children[0], "Invalid API key");
    } finally {
        await hook.unmount();
    }
});
