const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const React = require("react");
const renderer = require("react-test-renderer");
const typescript = require("typescript");

const projectRoot = path.resolve(__dirname, "..");
const phone = "+639171234567";
const session = {
  user: {
    id: "test-user",
    phone: "639171234567",
    phone_confirmed_at: "2026-12-05",
  },
};
const completedProfile = { first_name: "Ada", last_name: "Reyes", email: null };

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function createLoader(mocks) {
  const modules = new Map();

  function load(relativePath) {
    if (modules.has(relativePath)) return modules.get(relativePath);

    const filename = path.join(projectRoot, relativePath);
    const source = typescript.transpileModule(
      fs.readFileSync(filename, "utf8"),
      {
        compilerOptions: {
          module: typescript.ModuleKind.CommonJS,
          target: typescript.ScriptTarget.ES2022,
        },
      },
    ).outputText;
    const loadedModule = { exports: {} };

    new Function("module", "exports", "require", source)(
      loadedModule,
      loadedModule.exports,
      (moduleName) => {
        if (Object.hasOwn(mocks, moduleName)) return mocks[moduleName];
        if (moduleName.startsWith("@/"))
          return load(moduleName.slice(2) + ".ts");

        return require(moduleName);
      },
    );

    modules.set(relativePath, loadedModule.exports);
    return loadedModule.exports;
  }

  return load;
}

async function createHarness(hookName, options = {}) {
  const calls = {
    navigation: [],
    from: [],
    otp: [],
    phoneUpdates: [],
    signOut: [],
    verification: [],
    profile: [],
    snackbars: [],
  };
  const active = { focused: true };
  const auth = {
    session: null,
    user: null,
    isLoading: false,
    profileError: "",
    fetchUserData: async () => null,
    ...options.auth,
  };
  const router = {
    replace: (route) => calls.navigation.push(["replace", route]),
    push: (route) => calls.navigation.push(["push", route]),
    dismissTo: (route) => calls.navigation.push(["dismissTo", route]),
    canDismiss: () => true,
    dismissAll: () => calls.navigation.push(["dismissAll"]),
  };
  const rootNavigation = {
    isFocused: () => active.focused,
    getState: () => options.containerState?.routes[0].state,
    dispatch: (action) => {
      calls.navigation.push(["dispatch", action]);
      options.dispatch?.(action);
    },
  };
  const snackbar = {
    showSnackbarOnConsumerEntry: (message) => calls.snackbars.push(message),
  };
  const load = createLoader({
    "expo-router": {
      useRouter: () => router,
      useNavigation: () => rootNavigation,
      useFocusEffect: (callback) => React.useEffect(callback, [callback]),
      useLocalSearchParams: () =>
        options.params ?? { intent: "login", callingCode: "+63", phone },
    },
    "@/src/config/supabaseClient": {
      supabase: {
        auth: {
          getSession: async () => ({
            data: { session: auth.session },
            error: null,
          }),
          updateUser: async (attributes) => {
            calls.phoneUpdates.push(attributes);
            return { error: null };
          },
          signOut: async (options) => {
            calls.signOut.push(options);
            return { error: null };
          },
          signInWithOtp: async (credentials) => {
            calls.otp.push(credentials);
            return options.otp?.() ?? { error: null };
          },
          verifyOtp: async (credentials) => {
            calls.verification.push(credentials);
            return options.verify?.() ?? { data: { session }, error: null };
          },
        },
        from(table) {
          calls.from.push(table);

          return {
            select: () => ({
              order: () =>
                options.countries?.() ?? {
                  data: [
                    {
                      id: 1,
                      country_code: "PH",
                      calling_code: "+63",
                      flag_path: "PH.png",
                    },
                  ],
                  error: null,
                },
            }),
          };
        },
        storage: {
          from: (bucket) => ({
            getPublicUrl: (key) => ({
              data: { publicUrl: `https://local.test/${bucket}/${key}` },
            }),
          }),
        },
        async rpc(procedure, params) {
          calls.profile.push({ procedure, params });
          return options.rpc?.() ?? { error: null };
        },
      },
      get publicSupabase() {
        return this.supabase;
      },
    },
    "@/src/features/auth/socialOAuth": {
      openSocialOAuth: options.socialOAuth ?? (async () => false),
    },
    "@/src/hooks/useAuth": { useAuth: () => auth },
    "@/src/hooks/useSnackbar": {
      useSnackbar: () => snackbar,
    },
  });
  const hook = load(`src/features/auth/${hookName}.ts`)[hookName];
  let current;
  let rendered;

  function Probe() {
    current = hook();

    return null;
  }

  await renderer.act(async () => {
    rendered = renderer.create(React.createElement(Probe));
  });

  return {
    calls,
    active,
    get current() {
      return current;
    },
    async action(method, ...parameters) {
      await renderer.act(async () => current[method](...parameters));
    },
    async updateAuth(next) {
      Object.assign(auth, next);
      await renderer.act(async () =>
        rendered.update(React.createElement(Probe)),
      );
    },
    async unmount() {
      await renderer.act(async () => rendered.unmount());
    },
  };
}

test("PH auth normalizes common mobile formats and rejects invalid national numbers", () => {
  const { buildPhoneNumber } = createLoader({
    "@/src/config/supabaseClient": { supabase: {} },
  })("src/features/auth/phoneAuth.ts");

  for (const value of [
    "9171234567",
    "09171234567",
    "639171234567",
    "+63 (917) 123-4567",
  ]) {
    assert.equal(buildPhoneNumber(value, "+63"), phone);
  }
  for (const value of [
    "917123456",
    "8171234567",
    "+159171234567",
    "63917123456a",
    "",
  ]) {
    assert.equal(buildPhoneNumber(value, "+63"), null);
  }

  assert.equal(buildPhoneNumber("2025550123", "+1"), "+12025550123");
  assert.equal(buildPhoneNumber("+44 7700 900001", "+1"), null);
});

test("both OAuth entry buttons use the existing app entry after authorization", async () => {
  for (const [hookName, provider] of [
    ["useRegister", "google"],
    ["useLogin", "facebook"],
  ]) {
    const providers = [];
    const harness = await createHarness(hookName, {
      socialOAuth: async (selected) => {
        providers.push(selected);
        return true;
      },
    });

    try {
      await harness.action("handleSocial", provider);
      assert.deepEqual(providers, [provider]);
      assert.deepEqual(harness.calls.navigation, [["replace", "/"]]);
      assert.deepEqual(harness.calls.otp, []);
    } finally {
      await harness.unmount();
    }
  }
});

test("the OAuth browser callback exchanges its PKCE code once and requires the limited role", async () => {
  const callback = "palenque://auth/callback";
  const authorization =
    "https://local.test/auth/v1/authorize?code_challenge_method=s256";
  const exchanges = [];
  const launches = [];
  const signOuts = [];
  const starts = [];
  let accessRole = "palenque_phone_pending";

  const { openSocialOAuth, completeSocialOAuth } = createLoader({
    "expo-linking": {
      createURL: (path, options) => `${options.scheme}://${path}`,
      parse: (url) => ({
        queryParams: Object.fromEntries(new URL(url).searchParams),
      }),
    },
    "expo-web-browser": {
      openAuthSessionAsync: async (...args) => {
        launches.push(args);
        return { type: "success", url: `${callback}?code=signup-code` };
      },
    },
    "react-native": { Platform: { OS: "android" } },
    "@/src/config/supabaseClient": {
      supabase: {
        auth: {
          async signInWithOAuth(request) {
            starts.push(request);
            return { data: { url: authorization }, error: null };
          },
          async exchangeCodeForSession(code) {
            const claims = Buffer.from(
              JSON.stringify({ role: accessRole }),
            ).toString("base64url");
            exchanges.push(code);
            return {
              data: { session: { access_token: `header.${claims}.signature` } },
              error: null,
            };
          },
          async signOut(options) {
            signOuts.push(options);
          },
        },
      },
    },
  })("src/features/auth/socialOAuth.ts");

  assert.equal(await openSocialOAuth("facebook"), true);
  await completeSocialOAuth("signup-code");
  assert.deepEqual(exchanges, ["signup-code"]);
  assert.deepEqual(launches, [[authorization, callback]]);
  assert.deepEqual(starts, [
    {
      provider: "facebook",
      options: {
        redirectTo: callback,
        skipBrowserRedirect: true,
        scopes: "email public_profile",
      },
    },
  ]);

  accessRole = "authenticated";
  await assert.rejects(
    () => completeSocialOAuth("unrestricted-code"),
    /Couldn't finish signing in/,
  );
  assert.deepEqual(signOuts, [{ scope: "local" }]);
});

test("social registration prefills the form and sends a code on the same Auth account", async () => {
  const socialSession = {
    user: {
      id: "social-user",
      email: "ada@example.test",
      user_metadata: { full_name: "Ada de los Reyes" },
      identities: [{ provider: "facebook" }],
    },
  };
  const harness = await createHarness("useCompleteProfile", {
    auth: { session: socialSession, requiresPhoneVerification: true },
  });

  try {
    assert.equal(harness.current.socialStep, 1);
    assert.equal(harness.current.firstName, "Ada");
    assert.equal(harness.current.lastName, "de los Reyes");
    assert.equal(harness.current.email, "ada@example.test");
    assert.equal(harness.current.emailLocked, true);
    await harness.action("handleSave");
    assert.deepEqual(harness.calls.profile, []);

    await renderer.act(async () =>
      harness.current.phoneVerification.setPhone("9171234567"),
    );
    await renderer.act(async () =>
      harness.current.phoneVerification.handleSubmit(),
    );
    assert.deepEqual(harness.calls.phoneUpdates, [{ phone }]);
    assert.equal(harness.calls.navigation[0][1].params.social, "register");
    assert.deepEqual(harness.calls.otp, []);

    await harness.action("setFirstName", "Adela");
    await harness.updateAuth({
      session: {
        user: {
          ...socialSession.user,
          phone,
          phone_confirmed_at: "2026-12-07",
        },
      },
      requiresPhoneVerification: false,
    });
    assert.equal(harness.current.socialStep, 3);
    assert.equal(harness.current.firstName, "Adela");
  } finally {
    await harness.unmount();
  }
});

test("returning OAuth sends SMS to the stored number and rejects another account's response", async () => {
  const harness = await createHarness("useVerifyNumber", {
    auth: { session, requiresPhoneVerification: true },
    params: { social: "login", phone: "+639180000002" },
    verify: () => ({
      data: { session: { user: { ...session.user, id: "different-account" } } },
      error: null,
    }),
  });

  try {
    assert.equal(harness.current.canChangePhone, false);
    assert.deepEqual(harness.calls.otp, [
      { phone, options: { channel: "sms", shouldCreateUser: false } },
    ]);
    await harness.action("setCode", "123456");
    await harness.action("handleVerify");
    assert.deepEqual(harness.calls.verification, [
      { phone, token: "123456", type: "sms" },
    ]);
    assert.deepEqual(harness.calls.signOut, [{ scope: "local" }]);
    assert.deepEqual(harness.calls.navigation, []);
  } finally {
    await harness.unmount();
  }
});

test("social registration checks a phone-change OTP before returning to the profile form", async () => {
  const harness = await createHarness("useVerifyNumber", {
    auth: {
      session: { user: { id: session.user.id } },
      requiresPhoneVerification: true,
    },
    params: { social: "register", phone, callingCode: "+63" },
  });

  try {
    await harness.action("setCode", "123456");
    await harness.action("handleVerify");
    await harness.updateAuth({ requiresPhoneVerification: false });
    assert.deepEqual(harness.calls.verification, [
      { phone, token: "123456", type: "phone_change" },
    ]);
    assert.deepEqual(harness.calls.navigation, [
      ["dismissTo", "/(auth)/complete-profile"],
    ]);
  } finally {
    await harness.unmount();
  }
});

test("signup and login use SMS Auth, with new account creation allowed only by signup", async () => {
  for (const [hookName, intent] of [
    ["useRegister", "register"],
    ["useLogin", "login"],
  ]) {
    const harness = await createHarness(hookName);

    try {
      assert.equal(harness.current.country.countryCode, "PH");
      assert.equal(
        harness.current.country.flagUrl,
        "https://local.test/country-flags/PH.png",
      );
      assert.deepEqual(harness.calls.from, ["country_calling_codes"]);
      assert.equal(harness.current.canSubmit, false);
      await harness.action("setPhone", "09171234567");
      assert.equal(harness.current.canSubmit, true);
      await harness.action("handleSubmit");

      assert.deepEqual(harness.calls.otp, [
        {
          phone,
          options: { channel: "sms", shouldCreateUser: intent === "register" },
        },
      ]);
      assert.equal(
        harness.calls.navigation[0][1].pathname,
        "/(auth)/verify-number",
      );
      assert.equal(harness.calls.navigation[0][1].params.intent, intent);
      assert.equal(harness.calls.navigation[0][1].params.phone, phone);
      assert.equal(harness.calls.profile.length, 0);
      const deadline = Number(
        harness.calls.navigation[0][1].params.resendAfter,
      );
      assert.ok(deadline > Date.now() + 119_000);
      assert.ok(deadline <= Date.now() + 120_000);
    } finally {
      await harness.unmount();
    }
  }
});

test("login reports unregistered numbers without creating an account or navigating", async () => {
  const harness = await createHarness("useLogin", {
    otp: () => ({ error: { code: "otp_disabled" } }),
  });

  try {
    await harness.action("setPhone", "9171234567");
    await harness.action("handleSubmit");

    assert.match(harness.current.error, /No account was found/);
    assert.equal(harness.current.loading, false);
    assert.equal(harness.calls.otp[0].options.shouldCreateUser, false);
    assert.deepEqual(harness.calls.navigation, []);
  } finally {
    await harness.unmount();
  }
});

test("a pending OTP request is submitted once and cannot navigate after leaving", async () => {
  let resolveRequest;
  const pending = new Promise((resolve) => {
    resolveRequest = resolve;
  });
  const harness = await createHarness("useRegister", { otp: () => pending });

  try {
    await harness.action("setPhone", "9171234567");
    await renderer.act(async () => {
      const first = harness.current.handleSubmit();
      const second = harness.current.handleSubmit();

      harness.active.focused = false;
      resolveRequest({ error: null });
      await Promise.all([first, second]);
    });

    assert.equal(harness.calls.otp.length, 1);
    assert.deepEqual(harness.calls.navigation, []);
  } finally {
    await harness.unmount();
  }
});

test("an invalid SMS code stays on verification with a retryable error", async () => {
  const harness = await createHarness("useVerifyNumber", {
    verify: () => ({ data: { session: null }, error: { code: "otp_expired" } }),
  });

  try {
    await harness.action("setCode", "123 456");
    await harness.action("handleVerify");

    assert.deepEqual(harness.calls.verification, [
      { phone, token: "123456", type: "sms" },
    ]);
    assert.match(harness.current.error, /incorrect or has expired/);
    assert.equal(harness.current.canVerify, true);
    assert.deepEqual(harness.calls.navigation, []);
  } finally {
    await harness.unmount();
  }
});

test("resend preserves the auth intent, clears the old code, and enforces a deadline", async () => {
  const harness = await createHarness("useVerifyNumber");

  try {
    await harness.action("setCode", "123456");
    await harness.action("handleResend");
    await harness.action("handleResend");

    assert.equal(harness.current.resendTimeout, 120);
    assert.equal(harness.current.code, "");
    assert.deepEqual(harness.calls.otp, [
      { phone, options: { channel: "sms", shouldCreateUser: false } },
    ]);
  } finally {
    await harness.unmount();
  }
});

test("completed accounts retain home navigation after verification", async () => {
  for (const intent of ["login", "register"]) {
    const harness = await createHarness("useVerifyNumber", {
      params: { phone, callingCode: "+63", intent },
    });

    try {
      await harness.action("setCode", "123456");
      await harness.action("handleVerify");
      assert.deepEqual(harness.calls.navigation, []);
      await harness.updateAuth({
        session,
        user: completedProfile,
        isLoading: true,
      });
      assert.deepEqual(harness.calls.navigation, []);
      await harness.updateAuth({ isLoading: false });

      assert.deepEqual(
        harness.calls.snackbars,
        intent === "login"
          ? ["You’re logged in! Let’s find something fresh."]
          : [],
      );
      await harness.updateAuth({ user: completedProfile });
      assert.equal(harness.calls.snackbars.length, intent === "login" ? 1 : 0);
      assert.deepEqual(harness.calls.navigation, [
        ["dismissAll"],
        ["replace", "/(app)/(consumer-tabs)/home"],
      ]);
    } finally {
      await harness.unmount();
    }
  }
});

test("incomplete login and registration reset the root stack and discard every previous route", async () => {
  const {
    StackRouter,
  } = require("expo-router/build/react-navigation/routers/StackRouter");
  const CommonActions = require("expo-router/build/react-navigation/routers/CommonActions");
  const stackRouter = StackRouter({ initialRouteName: "(app)" });
  const routeNames = [
    "(app)",
    "(auth)/login",
    "(auth)/register",
    "(auth)/verify-number",
    "(auth)/complete-profile",
  ];
  const routerOptions = { routeNames, routeGetIdList: {} };

  for (const intent of ["login", "register"]) {
    for (const user of [
      null,
      { first_name: "Ada", last_name: null },
      { first_name: "", last_name: "Reyes" },
    ]) {
      const rootState = {
        key: "navigator:root-0",
        routeKeySeq: 4,
        routeNames,
        type: "stack",
        stale: false,
        index: 3,
        routes: [
          {
            name: "(app)",
            key: "consumer-history",
            state: {
              routes: [
                {
                  name: "(consumer-tabs)",
                  state: { routes: [{ name: "profile/index" }] },
                },
              ],
            },
          },
          { name: "(auth)/login", key: "login-history" },
          { name: "(auth)/register", key: "register-history" },
          { name: "(auth)/verify-number", key: "verification-history" },
        ],
        history: [{ type: "route", key: "consumer-history" }],
        preloadedRoutes: [{ name: "(app)" }],
        preloadedRouteKeys: ["consumer-history"],
      };
      const containerState = {
        key: "navigator:container",
        routeKeySeq: 1,
        routeNames: ["__root", "+not-found", "_sitemap"],
        type: "stack",
        stale: false,
        index: 0,
        routes: [{ key: "__root:0", name: "__root", state: rootState }],
      };
      let result;
      const harness = await createHarness("useVerifyNumber", {
        params: { phone, callingCode: "+63", intent },
        containerState,
        dispatch(action) {
          assert.equal(action.target, rootState.key);
          result = stackRouter.getStateForAction(
            rootState,
            action,
            routerOptions,
          );
          containerState.routes[0].state = result.state;
        },
      });

      try {
        await harness.action("setCode", "123456");
        await harness.action("handleVerify");
        assert.deepEqual(harness.calls.navigation, []);
        await harness.updateAuth({ session, user, isLoading: true });
        assert.deepEqual(harness.calls.navigation, []);
        await harness.updateAuth({
          isLoading: false,
          profileError: "Profile unavailable",
        });
        assert.deepEqual(harness.calls.navigation, []);
        await harness.updateAuth({ profileError: "" });

        assert.equal(harness.calls.navigation.length, 1);
        assert.deepEqual(harness.calls.snackbars, []);
        assert.notEqual(result, "UNHANDLED");
        const state = result.state;

        assert.equal(containerState.routes.length, 1);
        assert.equal(containerState.routes[0].name, "__root");
        assert.equal(containerState.routes[0].state, state);
        assert.equal(state.index, 0);
        assert.equal(state.routes.length, 1);
        assert.equal(state.routes[0].name, "(auth)/complete-profile");
        assert.ok(state.routes[0].key);
        assert.equal(state.routes[0].state, undefined);
        assert.equal(state.history, undefined);
        assert.equal(state.preloadedRoutes, undefined);
        assert.equal(state.preloadedRouteKeys, undefined);
        assert.equal(
          stackRouter.getStateForAction(
            state,
            CommonActions.goBack(),
            routerOptions,
          ),
          "UNHANDLED",
        );
        await harness.updateAuth({ user });
        assert.equal(harness.calls.navigation.length, 1);
      } finally {
        await harness.unmount();
      }
    }
  }
});

test("retrying account hydration after a valid code does not verify the OTP again", async () => {
  let refreshes = 0;
  const harness = await createHarness("useVerifyNumber", {
    auth: {
      fetchUserData: async () => {
        refreshes += 1;
      },
    },
  });

  try {
    await harness.action("setCode", "123456");
    await harness.action("handleVerify");
    await harness.updateAuth({
      session,
      profileError: "Couldn't load account details.",
    });

    assert.equal(harness.current.isVerified, true);
    assert.equal(harness.current.canVerify, true);
    assert.deepEqual(harness.calls.navigation, []);
    await harness.action("handleVerify");

    assert.equal(refreshes, 1);
    assert.equal(harness.calls.verification.length, 1);
  } finally {
    await harness.unmount();
  }
});

test("profile completion skips address collection and waits for the shared context refresh", async () => {
  let resolveRefresh;
  const refresh = new Promise((resolve) => {
    resolveRefresh = resolve;
  });
  const harness = await createHarness("useCompleteProfile", {
    auth: { session, fetchUserData: () => refresh },
  });

  try {
    await harness.action("setFirstName", " Ada ");
    await harness.action("setLastName", "Reyes");
    let submission;

    await renderer.act(async () => {
      submission = harness.current.handleSave();
      await harness.current.handleSave();
    });

    assert.deepEqual(harness.calls.from, []);
    assert.deepEqual(harness.calls.navigation, []);
    assert.deepEqual(harness.calls.profile, [
      {
        procedure: "complete_phone_profile",
        params: {
          first_name_input: "Ada",
          last_name_input: "Reyes",
          email_input: null,
        },
      },
    ]);

    await renderer.act(async () => {
      resolveRefresh(completedProfile);
      await submission;
    });

    assert.deepEqual(harness.calls.navigation, [
      ["replace", "/(auth)/registration-complete"],
    ]);
  } finally {
    await harness.unmount();
  }
});

test("refresh retries preserve existing partial profile details and avoid duplicate writes", async () => {
  let attempts = 0;
  const harness = await createHarness("useCompleteProfile", {
    auth: {
      session,
      user: { first_name: "Ada", last_name: null, email: "ada@example.com" },
      fetchUserData: async () => {
        if (++attempts === 1) throw new Error("Network unavailable");

        return completedProfile;
      },
    },
  });

  try {
    assert.equal(harness.current.firstName, "Ada");
    assert.equal(harness.current.email, "ada@example.com");
    await harness.action("setLastName", "Reyes");
    await harness.action("handleSave");

    assert.equal(harness.current.error, "Network unavailable");
    assert.deepEqual(harness.calls.navigation, []);

    await harness.action("handleSave");

    assert.equal(harness.calls.profile.length, 1);
    assert.equal(
      harness.calls.profile[0].params.email_input,
      "ada@example.com",
    );
    assert.equal(harness.calls.navigation.length, 1);
  } finally {
    await harness.unmount();
  }
});

test("profile completion requires a confirmed phone session and validates contact email", async () => {
  for (const activeSession of [
    session,
    { user: { id: "test-user", phone } },
    null,
  ]) {
    const harness = await createHarness("useCompleteProfile", {
      auth: { session: activeSession },
    });

    try {
      await harness.action("setFirstName", "Ada");
      await harness.action("setLastName", "Reyes");
      await harness.action("setEmail", "invalid");
      await harness.action("handleSave");

      assert.deepEqual(harness.calls.profile, []);
      assert.equal(harness.current.canAccess, activeSession === session);
      if (activeSession === session)
        assert.match(harness.current.error, /valid email address/);
    } finally {
      await harness.unmount();
    }
  }
});

test("startup resumes incomplete phone registration and blocks recovery on a failed profile read", async () => {
  const harness = await createHarness("useAuthEntry", {
    auth: { session, isLoading: true },
  });

  try {
    assert.equal(harness.current.loading, true);

    await harness.updateAuth({
      isLoading: false,
      profileError: "Account details unavailable.",
    });
    assert.equal(harness.current.profileError, "Account details unavailable.");

    await harness.updateAuth({ profileError: "" });
    assert.equal(harness.current.destination, "/(auth)/complete-profile");

    await harness.updateAuth({ user: completedProfile });
    assert.equal(harness.current.destination, "/(app)/(consumer-tabs)/home");

    await harness.updateAuth({ session: null, user: null });
    assert.equal(harness.current.destination, "/(app)/(consumer-tabs)/home");
  } finally {
    await harness.unmount();
  }
});
