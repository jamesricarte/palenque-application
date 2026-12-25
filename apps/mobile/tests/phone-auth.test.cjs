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
    roles: ["consumer"],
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
      consumeReturningSocialSignIn:
        options.consumeReturningSocialSignIn ?? (() => false),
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

test("the OAuth callback accepts the role appropriate for the account's verified phone", async () => {
  const callback = "palenque://auth/callback";
  const authorization =
    "https://local.test/auth/v1/authorize?code_challenge_method=s256";
  const exchanges = [];
  const launches = [];
  const signOuts = [];
  const starts = [];
  let accessRole = "palenque_phone_pending";
  let authUser = { id: "test-user" };
  let accessToken;

  const oauth = createLoader({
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
              JSON.stringify({
                role: accessRole,
                amr: [{ method: "oauth" }],
              }),
            ).toString("base64url");
            accessToken = `header.${claims}.signature`;
            exchanges.push(code);
            return {
              data: {
                session: {
                  access_token: accessToken,
                  user: authUser,
                },
              },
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

  assert.equal(await oauth.openSocialOAuth("facebook"), true);
  await oauth.completeSocialOAuth("signup-code");
  assert.equal(oauth.consumeReturningSocialSignIn(accessToken), false);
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
    () => oauth.completeSocialOAuth("unrestricted-code"),
    /Couldn't finish signing in/,
  );
  assert.deepEqual(signOuts, [{ scope: "local" }]);

  authUser = session.user;
  await oauth.completeSocialOAuth("returning-code");
  assert.equal(oauth.consumeReturningSocialSignIn(accessToken), true);
  await oauth.completeSocialOAuth("returning-code");
  assert.equal(oauth.consumeReturningSocialSignIn(accessToken), false);
  assert.deepEqual(signOuts, [{ scope: "local" }]);
});

test("social registration preserves manual names and exposes the confirmed mobile number", async () => {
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
    assert.equal(harness.current.firstName, "");
    assert.equal(harness.current.lastName, "");
    assert.equal(harness.current.email, "ada@example.test");
    assert.equal(harness.current.emailLocked, true);
    assert.equal(harness.current.verifiedPhone, null);
    await harness.action("setFirstName", "Adela");
    await harness.action("setLastName", "Reyes");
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
    assert.equal(harness.current.lastName, "Reyes");
    assert.equal(harness.current.verifiedPhone, phone);
  } finally {
    await harness.unmount();
  }

  const resumed = await createHarness("useCompleteProfile", {
    auth: {
      session: {
        user: {
          ...session.user,
          email: "ada@example.test",
          user_metadata: { given_name: "Ada", family_name: "Reyes" },
          identities: [{ provider: "google" }],
        },
      },
      user: { first_name: "Adela", last_name: null, phone: "+639179999999" },
    },
  });

  try {
    assert.equal(resumed.current.socialStep, 3);
    assert.equal(resumed.current.firstName, "Adela");
    assert.equal(resumed.current.lastName, "");
    assert.equal(resumed.current.email, "ada@example.test");
    assert.equal(resumed.current.emailLocked, true);
    assert.equal(resumed.current.verifiedPhone, phone);
    assert.equal(resumed.current.isComplete, false);
  } finally {
    await resumed.unmount();
  }
});

test("an obsolete OAuth login OTP route cannot send or verify a code", async () => {
  const harness = await createHarness("useVerifyNumber", {
    auth: { session, requiresPhoneVerification: false },
    params: { social: "login", intent: "login", phone },
  });

  try {
    assert.equal(harness.current.isValidChallenge, false);
    await harness.action("handleResend");
    await harness.action("setCode", "123456");
    await harness.action("handleVerify");
    assert.deepEqual(harness.calls.otp, []);
    assert.deepEqual(harness.calls.verification, []);
    assert.deepEqual(harness.calls.navigation, []);
  } finally {
    await harness.unmount();
  }
});

test("social registration rejects an OTP response for another account", async () => {
  const harness = await createHarness("useVerifyNumber", {
    auth: { session, requiresPhoneVerification: true },
    params: { social: "register", phone },
    verify: () => ({
      data: { session: { user: { ...session.user, id: "different-account" } } },
      error: null,
    }),
  });

  try {
    assert.equal(harness.current.isValidChallenge, true);
    assert.deepEqual(harness.calls.otp, []);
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

test("startup denies existing accounts without consumer membership and gives admin precedence", async () => {
  for (const roles of [["rider"], ["admin", "consumer"]]) {
    const harness = await createHarness("useAuthEntry", {
      auth: { session, user: completedProfile, roles },
    });

    try {
      assert.equal(harness.current.permissionDenied, true);
      assert.deepEqual(harness.calls.navigation, []);
      assert.deepEqual(harness.calls.snackbars, []);
    } finally {
      await harness.unmount();
    }
  }
});

test("consumer enrollment upgrades the active account and admins can only switch accounts", async () => {
  const refreshedSessions = [];
  const rider = await createHarness("useConsumerPermission", {
    auth: {
      session,
      user: completedProfile,
      roles: ["rider"],
      fetchUserData: async (account) => {
        refreshedSessions.push(account);
        return completedProfile;
      },
    },
  });

  try {
    await rider.action("register");
    assert.deepEqual(rider.calls.profile, [
      { procedure: "register_consumer", params: undefined },
    ]);
    assert.deepEqual(refreshedSessions, [session]);
    assert.deepEqual(rider.calls.snackbars, [
      "You’re registered as a consumer.",
    ]);
    assert.deepEqual(rider.calls.navigation.at(-1), [
      "replace",
      "/(app)/(consumer-tabs)/home",
    ]);
  } finally {
    await rider.unmount();
  }

  const logoutDestinations = [];
  const admin = await createHarness("useConsumerPermission", {
    auth: {
      session,
      user: completedProfile,
      roles: ["consumer", "admin"],
      logout: async (destination) => logoutDestinations.push(destination),
    },
  });

  try {
    await admin.action("register");
    assert.deepEqual(admin.calls.profile, []);
    await admin.action("switchAccount");
    assert.deepEqual(logoutDestinations, ["/(auth)/login"]);
  } finally {
    await admin.unmount();
  }
});

test("returning OAuth reaches Home after loading the completed profile", async () => {
  const returningSession = {
    user: {
      ...session.user,
      identities: [{ provider: "google" }],
    },
  };
  const harness = await createHarness("useAuthEntry", {
    auth: { session: returningSession, isLoading: true },
  });

  try {
    assert.equal(harness.current.loading, true);
    assert.deepEqual(harness.calls.navigation, []);

    await harness.updateAuth({ user: completedProfile, isLoading: false });

    assert.equal(harness.current.loading, false);
    assert.equal(harness.current.destination, "/(app)/(consumer-tabs)/home");
    assert.deepEqual(harness.calls.navigation, []);
    assert.deepEqual(harness.calls.otp, []);
    assert.deepEqual(harness.calls.snackbars, []);
  } finally {
    await harness.unmount();
  }
});

test("a fresh OAuth login queues feedback once for a completed profile", async () => {
  for (const user of [completedProfile, null]) {
    const accessToken = "returning-oauth-token";
    let pending = true;
    const harness = await createHarness("useAuthEntry", {
      auth: {
        session: { ...session, access_token: accessToken },
        isLoading: true,
      },
      consumeReturningSocialSignIn: (token) => {
        if (!pending || token !== accessToken) return false;

        pending = false;
        return true;
      },
    });

    try {
      assert.deepEqual(harness.calls.snackbars, []);

      await harness.updateAuth({ user, isLoading: false });
      assert.equal(pending, false);

      await harness.updateAuth({ user: { ...completedProfile } });

      assert.deepEqual(
        harness.calls.snackbars,
        user ? ["You’re logged in! Let’s find something fresh."] : [],
      );
    } finally {
      await harness.unmount();
    }
  }
});

test("new and unfinished OAuth accounts reset to Complete Profile", async () => {
  for (const auth of [
    {
      session: { user: { id: session.user.id } },
      requiresPhoneVerification: true,
    },
    {
      session: {
        user: {
          ...session.user,
          identities: [{ provider: "facebook" }],
        },
      },
      requiresPhoneVerification: false,
    },
  ]) {
    const rootState = {
      key: "navigator:root",
      routeKeySeq: 2,
      routeNames: ["index", "(auth)/complete-profile"],
      type: "stack",
    };
    const harness = await createHarness("useAuthEntry", {
      auth,
      containerState: { routes: [{ state: rootState }] },
    });

    try {
      assert.equal(harness.current.destination, "/(auth)/complete-profile");
      assert.deepEqual(harness.calls.navigation, [
        [
          "dispatch",
          {
            type: "RESET",
            target: "navigator:root",
            payload: {
              ...rootState,
              stale: false,
              index: 0,
              routes: [{ name: "(auth)/complete-profile" }],
            },
          },
        ],
      ]);
      assert.deepEqual(harness.calls.otp, []);
    } finally {
      await harness.unmount();
    }
  }
});

test("OAuth callback parses provider failures in query and fragment without exposing raw details", () => {
  const callback = createLoader({})("src/features/auth/socialOAuthCallback.ts");

  assert.equal(
    callback.getSocialOAuthCallbackCode("palenque://auth/callback?code=valid"),
    "valid",
  );
  assert.throws(
    () =>
      callback.getSocialOAuthCallbackCode(
        "palenque://auth/callback#error=access_denied&error_description=private-provider-detail",
      ),
    /cancelled or permission/,
  );
  assert.throws(
    () =>
      callback.getSocialOAuthCallbackCode(
        "palenque://auth/callback?error_code=flow_state_expired&code=unused",
      ),
    /expired or was already used/,
  );
  assert.throws(
    () => callback.getSocialOAuthCallbackCode("palenque://auth/callback"),
    /incomplete/,
  );
  assert.match(
    callback.getSocialOAuthFailureMessage("bad_code_verifier"),
    /no longer matches this device/,
  );
});

test("OAuth attempts share one browser launch and release the lock after cancellation or failure", async () => {
  let releaseBrowser;
  let launches = 0;
  let authorizations = 0;
  let fail = false;
  const oauth = createLoader({
    "react-native": { Platform: { OS: "android" } },
    "expo-linking": {
      createURL: (path, options) => `${options.scheme}://${path}`,
    },
    "expo-web-browser": {
      openAuthSessionAsync: () => {
        launches += 1;
        return new Promise((resolve) => {
          releaseBrowser = resolve;
        });
      },
    },
    "@/src/config/supabaseClient": {
      supabase: {
        auth: {
          async signInWithOAuth() {
            authorizations += 1;
            if (fail) throw new Error("offline");
            return {
              data: {
                url: "https://provider.test/?code_challenge_method=s256",
              },
              error: null,
            };
          },
        },
      },
    },
  })("src/features/auth/socialOAuth.ts");

  const first = oauth.openSocialOAuth("google");
  const duplicate = oauth.openSocialOAuth("facebook");
  assert.equal(first, duplicate);
  await Promise.resolve();
  assert.equal(authorizations, 1);
  assert.equal(launches, 1);
  releaseBrowser({ type: "cancel" });
  assert.equal(await first, false);
  fail = true;
  await assert.rejects(oauth.openSocialOAuth("google"), /offline/);
  await assert.rejects(oauth.openSocialOAuth("facebook"), /offline/);
  assert.equal(authorizations, 3);
});

test("callback hook clears a previous error when a fresh successful callback arrives", async () => {
  let params = {};
  let linkingUrl = "palenque://auth/callback#error=access_denied";
  const exchanges = [];
  let current;
  let view;
  const renderStates = [];
  const callback = createLoader({
    react: React,
    "react-native": { Platform: { OS: "android" } },
    "expo-router": { useLocalSearchParams: () => params },
    "expo-linking": { useLinkingURL: () => linkingUrl },
    "expo-web-browser": {},
    "@/src/features/auth/socialOAuth": {
      completeSocialOAuth: async (code) => {
        exchanges.push(code);
      },
    },
  })("src/features/auth/useSocialCallback.ts");

  function Consumer() {
    current = callback.useSocialCallback();
    renderStates.push(current);
    return null;
  }

  try {
    await renderer.act(async () => {
      view = renderer.create(React.createElement(Consumer));
    });
    assert.match(current.error, /cancelled or permission/);
    assert.equal(current.complete, false);
    params = { code: "fresh-code" };
    linkingUrl = "palenque://auth/callback?code=fresh-code";
    await renderer.act(async () => {
      view.update(React.createElement(Consumer));
    });
    assert.equal(current.error, "");
    assert.equal(current.complete, true);
    assert.deepEqual(exchanges, ["fresh-code"]);
    const previousRenderCount = renderStates.length;

    params = { error: "access_denied" };
    await renderer.act(async () => {
      view.update(React.createElement(Consumer));
    });
    assert.equal(renderStates[previousRenderCount].complete, false);
    assert.equal(current.complete, false);
    assert.match(current.error, /cancelled or permission/);
    assert.deepEqual(exchanges, ["fresh-code"]);
  } finally {
    await renderer.act(async () => view?.unmount());
  }
});

test("a callback never replays a previous raw URL code when route params are missing or report failure", () => {
  const callback = createLoader({})("src/features/auth/socialOAuthCallback.ts");
  const previousUrl = "palenque://auth/callback?code=already-used";

  assert.throws(
    () => callback.getSocialOAuthRouteCode({}, previousUrl),
    /incomplete/,
  );
  assert.throws(
    () =>
      callback.getSocialOAuthRouteCode({ error: "access_denied" }, previousUrl),
    /cancelled or permission/,
  );
  assert.throws(
    () =>
      callback.getSocialOAuthCallbackCode(
        "palenque://auth/callback?code=first&code=second",
      ),
    /incomplete/,
  );
  assert.throws(
    () => callback.getSocialOAuthRouteCode({ code: ["first", "second"] }, null),
    /incomplete/,
  );
  assert.doesNotMatch(
    callback.getSocialOAuthFailureMessage("validation_failed"),
    /expired/,
  );
  assert.throws(
    () =>
      callback.getSocialOAuthRouteCode(
        { unrelated: "router-value" },
        "palenque://auth/callback#error=access_denied",
      ),
    /cancelled or permission/,
  );
});

test("consumer registration adds the role to a verified account with an existing profile", async () => {
  const harness = await createHarness("useVerifyNumber", {
    params: { phone, callingCode: "+63", intent: "register" },
    auth: {
      roles: ["rider"],
      fetchUserData: async () => completedProfile,
    },
  });

  try {
    await harness.action("setCode", "123456");
    await harness.action("handleVerify");
    await harness.updateAuth({ session, user: completedProfile });

    assert.deepEqual(harness.calls.profile, [
      { procedure: "register_consumer", params: undefined },
    ]);
    assert.deepEqual(harness.calls.snackbars, [
      "You’re registered as a consumer.",
    ]);
    assert.deepEqual(harness.calls.navigation, [
      ["dismissAll"],
      ["replace", "/(app)/(consumer-tabs)/home"],
    ]);
  } finally {
    await harness.unmount();
  }
});

test("existing-account consumer onboarding queues success after profile completion", async () => {
  const harness = await createHarness("useRegistrationComplete", {
    params: { roleEnrollment: "consumer" },
    auth: { session, user: completedProfile },
  });

  try {
    await harness.action("handleContinue");

    assert.deepEqual(harness.calls.snackbars, [
      "You’re registered as a consumer.",
    ]);
    assert.deepEqual(harness.calls.navigation.at(-1), [
      "replace",
      "/(app)/(consumer-tabs)/home",
    ]);
  } finally {
    await harness.unmount();
  }
});

test("startup sends an invalidated session to login without showing role denial", async () => {
  const harness = await createHarness("useAuthEntry", {
    auth: { requiresSignIn: true, roles: null },
  });

  try {
    assert.equal(harness.current.permissionDenied, false);
    assert.equal(harness.current.destination, "/(auth)/login");
  } finally {
    await harness.unmount();
  }
});
