const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const React = require("react");
const renderer = require("react-test-renderer");
const typescript = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

async function createHarness(platform) {
  const routes = { segments: ["(auth)", "verify-number"] };
  const announcements = [];
  const source = typescript.transpileModule(
    fs.readFileSync(
      path.join(__dirname, "../src/providers/SnackbarProvider.tsx"),
      "utf8",
    ),
    {
      compilerOptions: {
        module: typescript.ModuleKind.CommonJS,
        jsx: typescript.JsxEmit.React,
      },
    },
  ).outputText;
  const loaded = { exports: {} };
  const mocks = {
    react: React,
    "react-native": {
      Platform: { OS: platform },
      AccessibilityInfo: {
        announceForAccessibility: (message) => announcements.push(message),
        getRecommendedTimeoutMillis: () => {
          throw new Error("Snackbar duration must be exactly five seconds");
        },
      },
    },
    "expo-router": { useSegments: () => routes.segments },
    "react-native-safe-area-context": {
      useSafeAreaInsets: () => ({ bottom: 34 }),
    },
    "@/src/components/ui/Snackbar": {
      Snackbar: (props) => React.createElement("Snackbar", props),
    },
  };

  new Function("module", "exports", "require", source)(
    loaded,
    loaded.exports,
    (name) => mocks[name],
  );

  let context;
  let view;

  function Probe() {
    context = React.useContext(loaded.exports.SnackbarContext);
    return null;
  }

  function App() {
    return React.createElement(
      loaded.exports.SnackbarProvider,
      null,
      React.createElement(Probe),
    );
  }

  await renderer.act(async () => {
    view = renderer.create(React.createElement(App));
  });

  return {
    announcements,
    get snackbar() {
      return view.root.findAllByType("Snackbar")[0]?.props;
    },
    async show(message) {
      await renderer.act(async () => context.showSnackbar(message));
    },
    async queue(message) {
      await renderer.act(async () =>
        context.showSnackbarOnConsumerEntry(message),
      );
    },
    async enterConsumer() {
      routes.segments = ["(app)", "(consumer-tabs)", "home"];
      await renderer.act(async () => view.update(React.createElement(App)));
    },
    async unmount() {
      await renderer.act(async () => view.unmount());
    },
  };
}

test("login feedback waits for consumer entry, shows once above tabs, and remains mounted through fade out", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const harness = await createHarness("ios");

  try {
    await harness.queue("Welcome back!");
    assert.equal(harness.snackbar, undefined);
    await harness.enterConsumer();
    assert.equal(harness.snackbar.message, "Welcome back!");
    assert.equal(harness.snackbar.bottom, 114);
    assert.equal(harness.snackbar.visible, true);
    assert.deepEqual(harness.announcements, ["Welcome back!"]);
    await renderer.act(async () => context.mock.timers.tick(5000));
    assert.equal(harness.snackbar.visible, true);
    await renderer.act(async () => harness.snackbar.onShown());
    await renderer.act(async () => context.mock.timers.tick(4999));
    assert.equal(harness.snackbar.visible, true);
    await renderer.act(async () => context.mock.timers.tick(1));
    assert.equal(harness.snackbar.visible, false);
    assert.equal(harness.snackbar.message, "Welcome back!");
    await renderer.act(async () => harness.snackbar.onDismissed());
    await harness.enterConsumer();
    assert.equal(harness.snackbar, undefined);
  } finally {
    await harness.unmount();
  }
});

test("Android uses exactly five seconds and stale fade completion cannot remove a replacement", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const harness = await createHarness("android");

  try {
    await harness.show("First");
    assert.equal(harness.snackbar.bottom, 50);
    await renderer.act(async () => harness.snackbar.onShown());
    await renderer.act(async () => context.mock.timers.tick(5000));
    assert.equal(harness.snackbar.visible, false);
    const staleExit = harness.snackbar.onDismissed;
    const firstId = harness.snackbar.notificationId;
    await harness.show("Try again");
    assert.notEqual(harness.snackbar.notificationId, firstId);
    assert.equal(harness.snackbar.visible, true);
    await renderer.act(async () => staleExit());
    assert.equal(harness.snackbar.message, "Try again");
    await renderer.act(async () => context.mock.timers.tick(5000));
    assert.equal(harness.snackbar.visible, true);
    await renderer.act(async () => harness.snackbar.onShown());
    await renderer.act(async () => context.mock.timers.tick(5000));
    assert.equal(harness.snackbar.visible, false);
    await renderer.act(async () => harness.snackbar.onDismissed());
    assert.equal(harness.snackbar, undefined);
  } finally {
    await harness.unmount();
  }
});

test("animation fades in with scale, fades out before removal, and ignores cancelled completion", async () => {
  const animations = [];
  const calls = [];
  const source = typescript.transpileModule(
    fs.readFileSync(
      path.join(__dirname, "../src/hooks/useSnackbarAnimation.ts"),
      "utf8",
    ),
    { compilerOptions: { module: typescript.ModuleKind.CommonJS } },
  ).outputText;
  const loaded = { exports: {} };

  function createAnimation(config) {
    return {
      config,
      start(callback) {
        this.complete = callback;
        animations.push(this);
      },
      stop() {
        this.stopped = true;
      },
    };
  }

  const mocks = {
    react: React,
    "react-native": {
      Animated: {
        Value: class {
          constructor(value) {
            this.value = value;
          }
          setValue(value) {
            this.value = value;
          }
        },
        timing: (value, config) => createAnimation(config),
        parallel: (children) =>
          createAnimation(children.map((child) => child.config)),
      },
      Easing: { ease: "ease", out: () => "out", inOut: () => "inOut" },
    },
  };

  new Function("module", "exports", "require", source)(
    loaded,
    loaded.exports,
    (name) => mocks[name],
  );

  const props = {
    visible: true,
    notificationId: 1,
    onShown: () => calls.push("shown"),
    onDismissed: () => calls.push("dismissed"),
  };
  let view;

  function Probe() {
    loaded.exports.useSnackbarAnimation(props);
    return null;
  }

  await renderer.act(async () => {
    view = renderer.create(React.createElement(Probe));
  });

  try {
    assert.deepEqual(
      animations[0].config.map(({ duration, toValue, useNativeDriver }) => ({
        duration,
        toValue,
        useNativeDriver,
      })),
      [
        { duration: 200, toValue: 1, useNativeDriver: true },
        { duration: 200, toValue: 1, useNativeDriver: true },
      ],
    );
    await renderer.act(async () => animations[0].complete({ finished: true }));
    assert.deepEqual(calls, ["shown"]);
    props.visible = false;
    await renderer.act(async () => view.update(React.createElement(Probe)));
    assert.equal(animations[1].config.duration, 100);
    assert.equal(animations[1].config.toValue, 0);
    assert.deepEqual(calls, ["shown"]);
    props.visible = true;
    props.notificationId = 2;
    await renderer.act(async () => view.update(React.createElement(Probe)));
    assert.equal(animations[1].stopped, true);
    await renderer.act(async () => animations[1].complete({ finished: true }));
    assert.deepEqual(calls, ["shown"]);
    await renderer.act(async () => animations[2].complete({ finished: true }));
    props.visible = false;
    await renderer.act(async () => view.update(React.createElement(Probe)));
    await renderer.act(async () => animations[3].complete({ finished: true }));
    assert.deepEqual(calls, ["shown", "shown", "dismissed"]);
  } finally {
    await renderer.act(async () => view.unmount());
  }
});
