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
const userId = "registration-user";

function deferred() {
    let resolve;
    const promise = new Promise((complete) => {
        resolve = complete;
    });

    return { promise, resolve };
}

async function createHarness(options = {}) {
    const calls = {
        events: [],
        profiles: [],
        addresses: [],
        refreshes: [],
        routes: [],
    };
    const session = { user: { id: userId } };
    const auth = {
        session: Object.hasOwn(options, "session") ? options.session : session,
        async fetchUserData(currentSession) {
            calls.refreshes.push(currentSession);
            calls.events.push("refresh");

            if (options.refresh) await options.refresh();

            calls.events.push("refreshed");
        },
    };
    const supabase = {
        from(table) {
            if (table === "address_types") {
                const addressTypes = {
                    select() {
                        return addressTypes;
                    },
                    in() {
                        return addressTypes;
                    },
                    async order() {
                        return {
                            data: [{
                                id: 1,
                                code: "home",
                                display_name: "Home",
                                applicable_to: "user",
                            }],
                            error: null,
                        };
                    },
                };

                return addressTypes;
            }

            if (table === "users") {
                return {
                    update(payload) {
                        return {
                            async eq(property, targetId) {
                                calls.profiles.push({
                                    payload,
                                    property,
                                    targetId,
                                });
                                calls.events.push("profile-saved");

                                return { error: options.profileError ?? null };
                            },
                        };
                    },
                    select() {
                        return {
                            eq() {
                                return {
                                    async maybeSingle() {
                                        return {
                                            data: { user_id: userId },
                                            error: null,
                                        };
                                    },
                                };
                            },
                        };
                    },
                };
            }

            if (table === "addresses") {
                return {
                    update() {
                        return {
                            eq() {
                                return {
                                    async eq() {
                                        return { error: null };
                                    },
                                };
                            },
                        };
                    },
                    async insert(payload) {
                        calls.addresses.push(payload);
                        calls.events.push("address-saved");

                        return {
                            error: options.addressError ? options.addressError() : null,
                        };
                    },
                };
            }

            throw new Error(`Unexpected table: ${table}`);
        },
    };
    const { useCompleteProfile } = loadTypeScript(
        "src/features/auth/useCompleteProfile.ts",
        {
            react: React,
            "react-native": { Alert: { alert() {} } },
            "expo-router": {
                router: {
                    canDismiss: () => true,
                    dismissAll() {
                        calls.events.push("dismiss");
                    },
                    replace(route) {
                        calls.events.push("navigate");
                        calls.routes.push(route);
                    },
                },
                useLocalSearchParams: () => ({ id: options.routeId ?? userId }),
            },
            "expo-location": {
                async reverseGeocodeAsync() {
                    return [];
                },
            },
            "@/src/config/supabaseClient": { supabase },
            "@/src/hooks/useAuth": { useAuth: () => auth },
            "@/src/utils/getErrorMessage": { getErrorMessage },
            "@/src/utils/formHandler": {
                handleFormChange(setForm, property, value) {
                    setForm((previous) => ({ ...previous, [property]: value }));
                },
            },
        },
    );
    let current;
    let rendered;

    function Probe() {
        current = useCompleteProfile();

        return React.createElement("error", null, current.error);
    }

    await renderer.act(async () => {
        rendered = renderer.create(React.createElement(Probe));
    });
    await renderer.act(async () => {
        current.setFirstName("Mara");
        current.setLastName("Reyes");
        current.setEmail("mara@example.com");
        current.setStreetAddress("12 Market Street");
        current.setBarangay("Centro");
        current.setCity("Legazpi City");
        current.setProvince("Albay");
        current.setPostalCode("4500");
        await current.handleMapPress({
            nativeEvent: {
                coordinate: { latitude: 13.1391, longitude: 123.7438 },
            },
        });
    });

    return {
        auth,
        calls,
        get current() {
            return current;
        },
        async save() {
            await renderer.act(async () => current.handleSave());
        },
        async unmount() {
            await renderer.act(async () => rendered.unmount());
        },
    };
}

test("completion saves the profile and address, then awaits context refresh before navigating", async () => {
    const refresh = deferred();
    const harness = await createHarness({ refresh: () => refresh.promise });
    let saving;

    try {
        await renderer.act(async () => {
            saving = harness.current.handleSave();
        });

        assert.equal(harness.calls.profiles[0].payload.first_name, "Mara");
        assert.equal(harness.calls.profiles[0].payload.last_name, "Reyes");
        assert.equal(harness.calls.profiles[0].payload.email, "mara@example.com");
        assert.equal(harness.calls.addresses[0].owner_id, userId);
        assert.equal(harness.calls.refreshes[0], harness.auth.session);
        assert.deepEqual(harness.calls.events, [
            "profile-saved",
            "address-saved",
            "refresh",
        ]);
        assert.equal(harness.calls.routes.length, 0);
        assert.equal(harness.current.loading, true);

        await renderer.act(async () => {
            refresh.resolve();
            await saving;
        });

        assert.deepEqual(harness.calls.events.slice(-3), [
            "refreshed",
            "dismiss",
            "navigate",
        ]);
        assert.equal(harness.calls.routes[0], "/(app)/(consumer-tabs)/home");
        assert.equal(harness.current.loading, false);
    } finally {
        refresh.resolve();
        await saving;
        await harness.unmount();
    }
});

test("a context refresh failure stays retryable without inserting the saved address again", async () => {
    let refreshAttempts = 0;
    const harness = await createHarness({
        async refresh() {
            refreshAttempts += 1;

            if (refreshAttempts === 1) {
                throw new Error("Unable to refresh your profile");
            }
        },
    });

    try {
        await harness.save();

        assert.equal(harness.current.error, "Unable to refresh your profile");
        assert.equal(harness.current.loading, false);
        assert.equal(harness.calls.routes.length, 0);

        await harness.save();

        assert.equal(harness.calls.profiles.length, 1);
        assert.equal(harness.calls.addresses.length, 1);
        assert.equal(harness.calls.refreshes.length, 2);
        assert.equal(harness.calls.routes.length, 1);
        assert.equal(harness.current.error, "");
    } finally {
        await harness.unmount();
    }
});

test("failed address persistence cannot refresh context or navigate and retries the save", async () => {
    let addressAttempts = 0;
    const harness = await createHarness({
        addressError() {
            addressAttempts += 1;

            return addressAttempts === 1
                ? { message: "Unable to save address" }
                : null;
        },
    });

    try {
        await harness.save();

        assert.equal(harness.current.error, "Unable to save address");
        assert.equal(harness.calls.refreshes.length, 0);
        assert.equal(harness.calls.routes.length, 0);

        await harness.save();

        assert.equal(harness.calls.addresses.length, 2);
        assert.equal(harness.calls.refreshes.length, 1);
        assert.equal(harness.calls.routes.length, 1);
    } finally {
        await harness.unmount();
    }
});

test("failed user persistence cannot save an address, refresh context, or navigate", async () => {
    const harness = await createHarness({
        profileError: { message: "Unable to save profile" },
    });

    try {
        await harness.save();

        assert.equal(harness.current.error, "Unable to save profile");
        assert.equal(harness.calls.addresses.length, 0);
        assert.equal(harness.calls.refreshes.length, 0);
        assert.equal(harness.calls.routes.length, 0);
        assert.equal(harness.current.loading, false);
    } finally {
        await harness.unmount();
    }
});

test("missing or different account sessions cannot persist registration details", async () => {
    for (const session of [null, { user: { id: "different-user" } }]) {
        const harness = await createHarness({ session });

        try {
            await harness.save();

            assert.match(harness.current.error, /session is unavailable/);
            assert.equal(harness.calls.profiles.length, 0);
            assert.equal(harness.calls.addresses.length, 0);
            assert.equal(harness.calls.refreshes.length, 0);
            assert.equal(harness.calls.routes.length, 0);
        } finally {
            await harness.unmount();
        }
    }
});

test("rapid save taps persist the completed registration only once", async () => {
    const harness = await createHarness();

    try {
        await renderer.act(async () => {
            await Promise.all([
                harness.current.handleSave(),
                harness.current.handleSave(),
            ]);
        });

        assert.equal(harness.calls.profiles.length, 1);
        assert.equal(harness.calls.addresses.length, 1);
        assert.equal(harness.calls.refreshes.length, 1);
        assert.equal(harness.calls.routes.length, 1);
    } finally {
        await harness.unmount();
    }
});
