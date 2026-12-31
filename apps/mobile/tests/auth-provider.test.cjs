const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const typescript = require("typescript");

const projectRoot = path.resolve(__dirname, "..");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const deferred = () => {
  let resolve;
  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
};
const makeSession = (userId = "consumer-one") => ({
  user: { id: userId },
  access_token: `token-${userId}`,
});
const makeProfile = (userId = "consumer-one", firstName = "Maria") => ({
  user_id: userId,
  first_name: firstName,
  last_name: "Santos",
  status: "active",
  phone: "+639123456789",
  email: null,
  delivery_address: null,
  profile_image_path: null,
});

async function createHarness(options = {}) {
  const requests = [];
  const validations = [];
  const seenSessions = new Map();
  const sessionRefreshes = [];
  const logs = [];
  const navigation = [];
  const signOutResponse = deferred();
  let signOutCalls = 0;
  const sessionResponse =
    options.sessionResponse ??
    Promise.resolve({
      data: {
        session:
          options.session === undefined ? makeSession() : options.session,
      },
      error: null,
    });
  function rememberSession(session) {
    if (session) seenSessions.set(session.access_token, session.user);
    return session;
  }
  let authListener;
  let current;
  let rendered;
  let unsubscribed = false;
  const supabase = {
    auth: {
      getSession: async () => {
        const result = await sessionResponse;
        rememberSession(result.data.session);
        return result;
      },
      refreshSession() {
        const response = deferred();
        sessionRefreshes.push(response);

        return response.promise;
      },
      onAuthStateChange(listener) {
        authListener = listener;

        return {
          data: {
            subscription: {
              unsubscribe() {
                unsubscribed = true;
              },
            },
          },
        };
      },
      async signOut() {
        signOutCalls += 1;
        if (options.deferSignOut) return signOutResponse.promise;
        authListener("SIGNED_OUT", null);

        return { error: null };
      },
    },
    rpc(functionName, args) {
      if (functionName === "get_my_roles") {
        return Promise.resolve(
          options.roles ?? { data: ["consumer"], error: null },
        );
      }

      const request = { functionName, args, response: deferred() };
      requests.push(request);

      return request.response.promise;
    },
    from(table) {
      const request = { table, response: deferred() };
      const query = {
        select() {
          return query;
        },
        eq(column, value) {
          request.column = column;
          request.userId = value;

          return query;
        },
        maybeSingle() {
          requests.push(request);

          return request.response.promise;
        },
      };

      return query;
    },
    storage: {
      from() {
        return {
          getPublicUrl(profilePath) {
            return {
              data: { publicUrl: `https://storage.test/${profilePath}` },
            };
          },
        };
      },
    },
  };
  const filename = path.join(projectRoot, "src/providers/AuthProvider.tsx");
  const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
      jsx: typescript.JsxEmit.React,
      esModuleInterop: true,
    },
  }).outputText;
  const loadedModule = { exports: {} };

  vm.runInNewContext(
    source,
    {
      module: loadedModule,
      exports: loadedModule.exports,
      console: { error: (...arguments) => logs.push(arguments) },
      require(moduleName) {
        if (moduleName === "react") return React;
        if (moduleName === "@/src/config/supabaseClient") return { supabase };
        if (moduleName === "@/src/features/auth/validateStoredSession") {
          const helper = { exports: {} };
          const helperSource = typescript.transpileModule(
            fs.readFileSync(
              path.join(projectRoot, "src/features/auth/validateStoredSession.ts"),
              "utf8",
            ),
            { compilerOptions: { module: typescript.ModuleKind.CommonJS } },
          ).outputText;
          new Function("require", "exports", helperSource)(
            (name) => {
              if (name === "@/src/config/supabaseConfig") {
                return { supabaseConfig: { url: "https://app.test", publishableKey: "public" } };
              }
              if (name === "axios") {
                return {
                  isAxiosError: (error) => Boolean(error.response),
                  async get(url, config) {
                    assert.equal(url, "https://app.test/auth/v1/user");
                    const token = config.headers.Authorization.slice("Bearer ".length);
                    validations.push(token);

                    const result = (await options.getUser?.(token)) ?? {
                      data: { user: seenSessions.get(token) },
                      error: null,
                    };
                    if (result.error) throw {
                      response: {
                        status: result.error.status,
                        data: { error_code: result.error.code },
                      },
                    };
                    return { data: result.data.user ?? {} };
                  },
                };
              }
              return require(name);
            },
            helper.exports,
          );
          return helper.exports;
        }
        if (moduleName === "@/src/features/auth/phoneAuth") {
          return {
            getVerifiedPhone: (user) =>
              user?.phone_confirmed_at ? user.phone : null,
          };
        }
        if (moduleName === "@/src/features/auth/socialAccount") {
          return {
            needsSocialPhoneVerification: (session) =>
              session?.access_token === "pending-phone",
          };
        }
        if (moduleName === "@palenque/native-notifications") {
          return {
            async signOutWithPushCleanup(client, application, signOutOptions) {
              assert.equal(application, "mobile");
              if (options.pushCleanupError) throw options.pushCleanupError;
              return client.auth.signOut(signOutOptions);
            },
          };
        }
        if (moduleName === "expo-router") {
          return {
            router: {
              replace(route) {
                navigation.push(route);
              },
              canDismiss: () => false,
            },
          };
        }

        throw new Error(`Unexpected dependency: ${moduleName}`);
      },
    },
    { filename },
  );

  const { AuthProvider, AuthContext } = loadedModule.exports;

  function Probe() {
    current = React.useContext(AuthContext);

    return React.createElement("profile", null, current.user?.first_name ?? "");
  }

  await renderer.act(async () => {
    rendered = renderer.create(
      React.createElement(AuthProvider, null, React.createElement(Probe)),
    );
  });

  return {
    requests,
    validations,
    sessionRefreshes,
    logs,
    navigation,
    get signOutCalls() {
      return signOutCalls;
    },
    async beginLogout() {
      let result;

      await renderer.act(async () => {
        result = current.logout().then(
          () => ({ fulfilled: true }),
          (error) => ({ error }),
        );
      });

      return { result };
    },
    async resolveSignOut(error = null) {
      await renderer.act(async () => {
        if (!error) authListener("SIGNED_OUT", null);
        signOutResponse.resolve({ error });
      });
    },
    get current() {
      return current;
    },
    get unsubscribed() {
      return unsubscribed;
    },
    async resolveRequest(index, data, error = null) {
      await renderer.act(async () => {
        const resolvedData =
          requests[index].functionName && data !== null && !Array.isArray(data)
            ? [data]
            : data;

        requests[index].response.resolve({ data: resolvedData, error });
      });
    },
    async resolveSessionRefresh(index, session, error = null) {
      await renderer.act(async () => {
        if (!error) authListener("TOKEN_REFRESHED", rememberSession(session));

        sessionRefreshes[index].resolve({ data: { session }, error });
      });
    },
    async beginRefresh(nextSession = current.session) {
      let result;

      await renderer.act(async () => {
        result = current.fetchUserData(nextSession).then(
          () => ({ fulfilled: true }),
          (error) => ({ error }),
        );
      });

      return { result };
    },
    async emitSession(nextSession, event = "SIGNED_IN") {
      await renderer.act(async () => {
        authListener(event, rememberSession(nextSession));
      });
    },
    async unmount() {
      await renderer.act(async () => rendered.unmount());
    },
  };
}

test("initial loading waits for account details and normalizes its avatar URL", async () => {
  const harness = await createHarness();

  try {
    assert.equal(harness.current.isLoading, true);
    assert.equal(harness.current.user, null);
    assert.equal(harness.requests.length, 1);
    assert.equal(harness.requests[0].functionName, "get_my_profile");
    assert.equal(harness.requests[0].args, undefined);

    await harness.resolveRequest(0, {
      ...makeProfile(),
      profile_image_path: "profile-images/consumer-one/avatar.jpg",
    });

    assert.equal(harness.current.isLoading, false);
    assert.equal(harness.current.user.first_name, "Maria");
    assert.equal(
      harness.current.user.profile_image_url,
      "https://storage.test/profile-images/consumer-one/avatar.jpg",
    );
  } finally {
    await harness.unmount();
  }
});

test("admin membership is loaded for a phone-pending OAuth session", async () => {
  const harness = await createHarness({
    session: { ...makeSession(), access_token: "pending-phone" },
    roles: { data: ["admin", "consumer"], error: null },
  });

  try {
    assert.deepEqual(harness.current.roles, ["admin", "consumer"]);
    assert.equal(harness.current.isLoading, false);
    assert.equal(harness.current.user, null);
    assert.equal(harness.requests.length, 0);
  } finally {
    await harness.unmount();
  }
});

test("an initial profile RPC error resolves loading and records the profile error", async () => {
  const harness = await createHarness();

  try {
    await harness.resolveRequest(0, null, { message: "Network unavailable" });

    assert.equal(harness.current.user, null);
    assert.equal(harness.current.isLoading, false);
    assert.match(harness.current.profileError, /Couldn't load/);
  } finally {
    await harness.unmount();
  }
});

test("completed registration refreshes the same mounted context after an initially missing profile", async () => {
  const harness = await createHarness();

  try {
    await harness.resolveRequest(0, null);

    assert.equal(harness.current.user, null);
    assert.equal(harness.current.isLoading, false);
    assert.equal(harness.current.profileError, "");

    const refresh = await harness.beginRefresh();

    assert.equal(harness.current.isLoading, false);

    await harness.resolveRequest(1, makeProfile());

    assert.equal((await refresh.result).fulfilled, true);
    assert.equal(harness.current.user.first_name, "Maria");
    assert.equal(harness.current.user.last_name, "Santos");
  } finally {
    await harness.unmount();
  }
});

test("a delayed signup profile response cannot overwrite the completed profile", async () => {
  const harness = await createHarness();

  try {
    const refresh = await harness.beginRefresh();

    await harness.resolveRequest(1, makeProfile());
    await refresh.result;

    assert.equal(harness.current.isLoading, false);

    await harness.resolveRequest(0, {
      ...makeProfile(),
      first_name: null,
      last_name: null,
    });

    assert.equal(harness.current.user.first_name, "Maria");
    assert.equal(harness.current.user.last_name, "Santos");
    assert.equal(harness.current.isLoading, false);
  } finally {
    await harness.unmount();
  }
});

test("failed explicit refresh rejects while preserving the last good profile", async () => {
  const harness = await createHarness();

  try {
    await harness.resolveRequest(0, makeProfile());

    const refresh = await harness.beginRefresh();

    await harness.resolveRequest(1, null, { message: "Network unavailable" });

    assert.equal((await refresh.result).error.message, "Network unavailable");
    assert.equal(harness.current.user.first_name, "Maria");
    assert.equal(harness.current.isLoading, false);
    assert.match(harness.current.profileError, /Couldn't load/);
  } finally {
    await harness.unmount();
  }
});

test("account switching clears old data and rejects a refresh from the previous account", async () => {
  const harness = await createHarness();

  try {
    await harness.resolveRequest(0, makeProfile());
    const refresh = await harness.beginRefresh();

    await harness.emitSession(makeSession("consumer-two"));

    assert.equal(harness.current.user, null);
    assert.equal(harness.current.isLoading, true);
    assert.equal(harness.requests[2].functionName, "get_my_profile");
    assert.equal(harness.requests[2].args, undefined);

    await harness.resolveRequest(2, makeProfile("consumer-two", "Jose"));
    await harness.resolveRequest(1, makeProfile());

    assert.match(
      (await refresh.result).error.message,
      /account details changed/,
    );
    assert.equal(harness.current.user.first_name, "Jose");
    assert.equal(harness.current.user.user_id, "consumer-two");
  } finally {
    await harness.unmount();
  }
});

test("logout clears account and vendor data and blocks an in-flight profile response", async () => {
  const harness = await createHarness({
    roles: { data: ["consumer", "vendor"], error: null },
  });
  const store = {
    id: "vendor-one",
    description: "",
    vendor_status: "approved",
    market_id: 2,
  };

  try {
    await harness.resolveRequest(0, makeProfile());
    await renderer.act(async () => {
      harness.current.setVendorData(store, "previous-account");
    });
    assert.equal(harness.current.vendorData, null);

    await renderer.act(async () => {
      harness.current.setVendorData(store, makeSession().user.id);
    });
    assert.equal(harness.current.vendorData?.id, store.id);

    const refresh = await harness.beginRefresh();

    await renderer.act(async () => harness.current.logout());
    await harness.resolveRequest(1, makeProfile());

    assert.match(
      (await refresh.result).error.message,
      /account details changed/,
    );
    assert.equal(harness.current.session, null);
    assert.equal(harness.current.user, null);
    assert.equal(harness.current.vendorData, null);
    assert.equal(harness.current.isLoading, false);
  } finally {
    await harness.unmount();
  }
});

test("logout keeps the authenticated session available if push cleanup fails", async () => {
  const cleanupError = new Error("Unable to unregister this installation.");
  const harness = await createHarness({ pushCleanupError: cleanupError });

  try {
    await harness.resolveRequest(0, makeProfile());

    const logout = await harness.beginLogout();

    assert.equal((await logout.result).error, cleanupError);
    assert.equal(harness.signOutCalls, 0);
    assert.equal(harness.current.session.user.id, makeSession().user.id);
    assert.equal(harness.current.isLoading, false);
    assert.deepEqual(harness.navigation, []);
  } finally {
    await harness.unmount();
  }
});

test("same-account token changes update the session without refetching or resetting profile data", async () => {
  const harness = await createHarness();

  try {
    await harness.resolveRequest(0, makeProfile());
    await harness.emitSession(
      {
        ...makeSession(),
        access_token: "refreshed-token",
      },
      "TOKEN_REFRESHED",
    );

    assert.equal(harness.requests.length, 1);
    assert.equal(harness.current.session.access_token, "refreshed-token");
    assert.equal(harness.current.user.first_name, "Maria");
    assert.equal(harness.current.isLoading, false);
  } finally {
    await harness.unmount();
  }
});

test("OAuth signup waits for phone verification before hydrating the same account", async () => {
  const harness = await createHarness({
    session: { ...makeSession(), access_token: "pending-phone" },
  });

  try {
    assert.equal(harness.current.requiresPhoneVerification, true);
    assert.equal(harness.current.isLoading, false);
    assert.equal(harness.requests.length, 0);
    assert.equal(harness.sessionRefreshes.length, 0);

    await harness.emitSession(makeSession());
    assert.equal(harness.current.requiresPhoneVerification, false);
    assert.equal(harness.current.isLoading, true);
    assert.equal(harness.requests.length, 1);

    await harness.resolveRequest(0, makeProfile());
    assert.equal(harness.current.user.first_name, "Maria");
  } finally {
    await harness.unmount();
  }
});

test("a returning OAuth session cached under the old gate refreshes before hydrating the profile", async () => {
  const returningSession = makeSession();
  returningSession.user.phone = "639123456789";
  returningSession.user.phone_confirmed_at = "2026-12-07T12:30:00Z";
  const harness = await createHarness({
    session: { ...returningSession, access_token: "pending-phone" },
  });

  try {
    assert.equal(harness.current.isLoading, true);
    assert.equal(harness.requests.length, 0);
    assert.equal(harness.sessionRefreshes.length, 1);

    await harness.resolveSessionRefresh(0, returningSession);

    assert.equal(harness.current.requiresPhoneVerification, false);
    assert.equal(harness.current.isLoading, true);
    assert.equal(harness.requests.length, 1);

    await harness.resolveRequest(0, makeProfile());

    assert.equal(harness.current.user.first_name, "Maria");
    assert.equal(harness.current.isLoading, false);
  } finally {
    await harness.unmount();
  }
});

test("a failed legacy session refresh can be retried without starting phone enrollment", async () => {
  const returningSession = makeSession();
  returningSession.user.phone = "639123456789";
  returningSession.user.phone_confirmed_at = "2026-12-07T12:30:00Z";
  const harness = await createHarness({
    session: { ...returningSession, access_token: "pending-phone" },
  });

  try {
    await harness.resolveSessionRefresh(0, null, { message: "Offline" });

    assert.match(harness.current.profileError, /restore your account session/);
    assert.equal(harness.current.isLoading, false);
    assert.equal(harness.requests.length, 0);

    const retry = await harness.beginRefresh();

    await harness.resolveSessionRefresh(1, returningSession);
    await harness.resolveRequest(0, makeProfile());

    assert.equal((await retry.result).fulfilled, true);
    assert.equal(harness.current.profileError, "");
    assert.equal(harness.current.isLoading, false);
  } finally {
    await harness.unmount();
  }
});

test("a late getSession result cannot replace a newer sign-in", async () => {
  const initialSession = deferred();
  const harness = await createHarness({
    sessionResponse: initialSession.promise,
  });

  try {
    await harness.emitSession(makeSession("consumer-two"));
    await harness.resolveRequest(0, makeProfile("consumer-two", "Jose"));
    await renderer.act(async () => {
      initialSession.resolve({ data: { session: makeSession() }, error: null });
    });

    assert.equal(harness.current.session.user.id, "consumer-two");
    assert.equal(harness.current.user.first_name, "Jose");
    assert.equal(harness.requests.length, 1);
  } finally {
    await harness.unmount();
  }
});

test("guest startup resolves loading and unmount cancels late profile state updates", async () => {
  const guest = await createHarness({ session: null });

  assert.equal(guest.current.isLoading, false);
  assert.equal(guest.requests.length, 0);

  await guest.unmount();

  const harness = await createHarness();

  await harness.unmount();
  await harness.resolveRequest(0, makeProfile());

  assert.equal(harness.unsubscribed, true);
  assert.equal(harness.current.user, null);
});

test("logout keeps global loading idle and waits for signOut before redirecting", async () => {
  const harness = await createHarness({ deferSignOut: true });

  try {
    await harness.resolveRequest(0, makeProfile());
    const logout = await harness.beginLogout();

    assert.equal(harness.signOutCalls, 1);
    assert.deepEqual(harness.navigation, []);
    assert.equal(harness.current.isLoading, false);
    assert.equal(harness.current.user.first_name, "Maria");

    await harness.resolveSignOut();
    assert.equal((await logout.result).fulfilled, true);
    assert.deepEqual(harness.navigation, ["/"]);
    assert.equal(harness.current.user, null);
  } finally {
    await harness.unmount();
  }
});

test("failed logout rejects without redirecting or clearing the account", async () => {
  const harness = await createHarness({ deferSignOut: true });

  try {
    await harness.resolveRequest(0, makeProfile());
    const logout = await harness.beginLogout();

    await harness.resolveSignOut({ message: "Offline" });
    assert.equal((await logout.result).error.message, "Offline");
    assert.deepEqual(harness.navigation, []);
    assert.equal(harness.current.user.first_name, "Maria");
    assert.equal(harness.current.session.user.id, "consumer-one");
    assert.equal(harness.current.isLoading, false);
  } finally {
    await harness.unmount();
  }
});

test("a rejected restored token signs out locally before any role lookup", async () => {
  const response = deferred();
  const harness = await createHarness({
    getUser: () => response.promise,
    roles: { data: [], error: null },
  });

  try {
    assert.equal(harness.current.isLoading, true);
    assert.equal(harness.current.roles, null);
    assert.equal(harness.requests.length, 0);
    await renderer.act(async () => {
      response.resolve({
        data: { user: null },
        error: { status: 403, code: "session_not_found" },
      });
    });
    assert.equal(harness.signOutCalls, 1);
    assert.equal(harness.requests.length, 0);
    assert.equal(harness.current.session, null);
    assert.equal(harness.current.requiresSignIn, true);
    assert.equal(harness.current.roles, null);
    assert.equal(harness.current.isLoading, false);
  } finally {
    await harness.unmount();
  }
});

test("a temporary Auth failure shows a retry error and keeps the restored session", async () => {
  const harness = await createHarness({
    getUser: async () => ({
      data: { user: null },
      error: { status: 503, message: "Unavailable" },
    }),
  });

  try {
    assert.equal(harness.signOutCalls, 0);
    assert.equal(harness.current.session.user.id, "consumer-one");
    assert.equal(harness.current.roles, null);
    assert.match(harness.current.profileError, /verify your session/);
    assert.equal(harness.requests.length, 0);
  } finally {
    await harness.unmount();
  }
});

test("a late Auth rejection cannot sign out a replacement account", async () => {
  const response = deferred();
  const harness = await createHarness({
    getUser: (token) =>
      token === "token-consumer-one" ? response.promise : undefined,
  });

  try {
    await harness.emitSession(makeSession("consumer-two"));
    assert.deepEqual(harness.validations, [
      "token-consumer-one",
      "token-consumer-two",
    ]);
    await harness.resolveRequest(0, makeProfile("consumer-two"));
    await renderer.act(async () => {
      response.resolve({
        data: { user: null },
        error: { status: 403, code: "session_not_found" },
      });
    });
    assert.equal(harness.current.user.user_id, "consumer-two");
    assert.equal(harness.signOutCalls, 0);
  } finally {
    await harness.unmount();
  }
});
