const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const projectRoot = path.resolve(__dirname, "..");
const typescript = require(path.join(projectRoot, "node_modules/typescript"));
const React = require(path.join(projectRoot, "node_modules/react"));
const renderer = require(path.join(projectRoot, "node_modules/react-test-renderer"));

global.IS_REACT_ACT_ENVIRONMENT = true;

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
            console: { error() {} },
            require(moduleName) {
                if (Object.hasOwn(mocks, moduleName)) return mocks[moduleName];

                throw new Error(`Unexpected dependency: ${moduleName}`);
            },
        },
        { filename },
    );

    return loadedModule.exports;
}

const { getErrorMessage } = loadTypeScript("src/utils/getErrorMessage.ts");
const phone = "+639123456789";
const user = { id: "new-auth-user", email: `${phone}@palenque.dev` };

function authenticatedResult() {
    return { data: { user, session: { user } }, error: null };
}

async function createHarness(options = {}) {
    const calls = {
        signUp: [],
        signIn: [],
        insert: [],
        navigate: [],
        profile: [],
    };
    const auth = {
        async signUp(credentials) {
            calls.signUp.push(credentials);

            return options.signUp ? options.signUp() : authenticatedResult();
        },
        async signInWithPassword(credentials) {
            calls.signIn.push(credentials);

            return options.signIn ? options.signIn() : authenticatedResult();
        },
    };
    const query = {
        select() {
            return query;
        },
        eq(property, value) {
            calls.profile.push({ property, value });

            return query;
        },
        async maybeSingle() {
            return {
                data: options.profile ?? null,
                error: options.profileError ?? null,
            };
        },
        async insert(payload) {
            calls.insert.push(payload);

            return options.insert ? options.insert() : { error: null };
        },
    };
    const { useCreatePassword } = loadTypeScript(
        "src/features/auth/useCreatePassword.ts",
        {
            react: React,
            "expo-router": {
                router: {
                    replace(destination) {
                        calls.navigate.push(destination);
                    },
                },
                useLocalSearchParams: () => ({
                    phone: Object.hasOwn(options, "phone") ? options.phone : phone,
                }),
            },
            "@/src/config/supabaseClient": {
                supabase: { auth, from: () => query },
            },
            "@/src/utils/formHandler": {
                handleFormChange: (setForm, property, value) =>
                    setForm((previous) => ({ ...previous, [property]: value })),
            },
            "@/src/utils/getErrorMessage": { getErrorMessage },
        },
    );
    let current;
    let rendered;

    function Probe() {
        current = useCreatePassword();

        return React.createElement("error", null, current.error);
    }

    await renderer.act(async () => {
        rendered = renderer.create(React.createElement(Probe));
    });
    await renderer.act(async () => {
        current.setPassword("Testing123!");
        current.setConfirmPassword("Testing123!");
    });

    return {
        calls,
        get current() {
            return current;
        },
        get rendered() {
            return rendered;
        },
        async confirm() {
            await renderer.act(async () => current.handleConfirm());
        },
        async unmount() {
            await renderer.act(async () => rendered.unmount());
        },
    };
}

test("new signup inserts the authenticated user's profile before navigation", async () => {
    const harness = await createHarness();

    try {
        await harness.confirm();

        assert.equal(harness.calls.signUp.length, 1);
        assert.equal(harness.calls.signIn.length, 0);
        assert.equal(harness.calls.insert.length, 1);
        assert.equal(harness.calls.insert[0].user_id, user.id);
        assert.equal(harness.calls.insert[0].phone, phone);
        assert.equal(
            harness.calls.navigate[0].pathname,
            "/(auth)/complete-profile",
        );
        assert.equal(harness.calls.navigate[0].params.id, user.id);
        assert.equal(harness.current.error, "");
        assert.equal(harness.current.loading, false);
    } finally {
        await harness.unmount();
    }
});

test("missing phone never creates an auth account", async () => {
    const harness = await createHarness({ phone: undefined });

    try {
        await harness.confirm();

        assert.match(harness.current.error, /verify your phone number/);
        assert.equal(harness.calls.signUp.length, 0);
        assert.equal(harness.calls.insert.length, 0);
    } finally {
        await harness.unmount();
    }
});

test("signup with email confirmation or mismatched session cannot insert or navigate", async () => {
    for (const session of [null, { user: { id: "different-user" } }]) {
        const harness = await createHarness({
            signUp: () => ({ data: { user, session }, error: null }),
        });

        try {
            await harness.confirm();

            assert.match(
                harness.current.error,
                /could not sign you in after registration/,
            );
            assert.equal(harness.calls.profile.length, 0);
            assert.equal(harness.calls.insert.length, 0);
            assert.equal(harness.calls.navigate.length, 0);
            assert.equal(harness.current.loading, false);
        } finally {
            await harness.unmount();
        }
    }
});

test("profile failure retains recoverable auth account and retries without signup", async () => {
    let attempts = 0;
    const harness = await createHarness({
        insert: () => ({
            error: ++attempts === 1 ? { message: "Profile insert failed" } : null,
        }),
    });

    try {
        await harness.confirm();

        assert.equal(harness.current.error, "Profile insert failed");
        assert.equal(harness.calls.navigate.length, 0);

        await harness.confirm();

        assert.equal(harness.calls.signUp.length, 1);
        assert.equal(harness.calls.signIn.length, 1);
        assert.equal(harness.calls.insert.length, 2);
        assert.equal(harness.calls.navigate.length, 1);
        assert.equal(harness.current.error, "");
    } finally {
        await harness.unmount();
    }
});

test("an existing Auth-only account recovers using its password", async () => {
    const harness = await createHarness({
        signUp: () => ({
            data: { user: null, session: null },
            error: { code: "user_already_exists", message: "Already registered" },
        }),
    });

    try {
        await harness.confirm();

        assert.equal(harness.calls.signIn.length, 1);
        assert.equal(harness.calls.signIn[0].password, "Testing123!");
        assert.equal(harness.calls.insert.length, 1);
        assert.equal(harness.calls.navigate.length, 1);
    } finally {
        await harness.unmount();
    }
});

test("an incomplete existing profile resumes without overwriting it", async () => {
    const harness = await createHarness({
        profile: {
            user_id: user.id,
            phone,
            first_name: null,
            last_name: null,
        },
    });

    try {
        await harness.confirm();

        assert.equal(harness.calls.insert.length, 0);
        assert.equal(harness.calls.navigate.length, 1);
    } finally {
        await harness.unmount();
    }
});

test("a completed account is directed to login without changing its profile", async () => {
    const harness = await createHarness({
        profile: {
            user_id: user.id,
            phone,
            first_name: "Existing",
            last_name: "Person",
        },
    });

    try {
        await harness.confirm();

        assert.match(harness.current.error, /already registered.*log in/);
        assert.equal(harness.calls.insert.length, 0);
        assert.equal(harness.calls.navigate.length, 0);
    } finally {
        await harness.unmount();
    }
});

test("wrong password on recovery cannot write a profile", async () => {
    const harness = await createHarness({
        signUp: () => ({
            data: { user: null, session: null },
            error: { code: "email_exists", message: "Already registered" },
        }),
        signIn: () => ({
            data: { user: null, session: null },
            error: { message: "Invalid login credentials" },
        }),
    });

    try {
        await harness.confirm();

        assert.equal(harness.current.error, "Invalid login credentials");
        assert.equal(harness.calls.insert.length, 0);
        assert.equal(harness.calls.navigate.length, 0);
    } finally {
        await harness.unmount();
    }
});

test("other signup failures remain readable and never attempt password recovery", async () => {
    const harness = await createHarness({
        signUp: () => ({
            data: { user: null, session: null },
            error: {
                response: {
                    data: { error: { message: "Please try again later" } },
                },
            },
        }),
    });

    try {
        await harness.confirm();

        assert.equal(harness.current.error, "Please try again later");
        assert.equal(
            harness.rendered.toJSON().children[0],
            "Please try again later",
        );
        assert.equal(harness.calls.signIn.length, 0);
        assert.equal(harness.calls.insert.length, 0);
        assert.equal(harness.current.loading, false);
    } finally {
        await harness.unmount();
    }
});

test("rapid submissions create only one account and profile", async () => {
    const harness = await createHarness();

    try {
        await renderer.act(async () => {
            await Promise.all([
                harness.current.handleConfirm(),
                harness.current.handleConfirm(),
            ]);
        });

        assert.equal(harness.calls.signUp.length, 1);
        assert.equal(harness.calls.insert.length, 1);
        assert.equal(harness.calls.navigate.length, 1);
    } finally {
        await harness.unmount();
    }
});
