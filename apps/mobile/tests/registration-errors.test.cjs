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
