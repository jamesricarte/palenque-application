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

const loadModule = (relativePath, mocks, globals = {}) => {
  const loaded = { exports: {} };
  const source = typescript.transpileModule(
    fs.readFileSync(path.join(projectRoot, relativePath), "utf8"),
    {
      compilerOptions: {
        module: typescript.ModuleKind.CommonJS,
        target: typescript.ScriptTarget.ES2022,
        jsx: typescript.JsxEmit.ReactJSX,
      },
    },
  ).outputText;

  vm.runInNewContext(source, {
    module: loaded,
    exports: loaded.exports,
    console,
    ...globals,
    require(moduleName) {
      return Object.hasOwn(mocks, moduleName)
        ? mocks[moduleName]
        : require(require.resolve(moduleName, { paths: [projectRoot] }));
    },
  });

  return loaded.exports;
};

const mountHook = async (useHook) => {
  let value;
  let root;
  const Harness = () => {
    value = useHook();
    return null;
  };

  await renderer.act(async () => {
    root = renderer.create(React.createElement(Harness));
  });

  return {
    get value() {
      return value;
    },
    async unmount() {
      await renderer.act(async () => root.unmount());
    },
    async rerender() {
      await renderer.act(async () => root.update(React.createElement(Harness)));
    },
  };
};

test("bottom sheet fades, dismisses keyboard, and supports slow swipes and paused drag thresholds", async () => {
  let now = 1000;
  let closed = 0;
  let keyboardDismissals = 0;
  let visible = true;
  const timings = [];
  class AnimatedValue {
    constructor(value) {
      this.value = value;
    }
    setValue(value) {
      this.value = value;
    }
    stopAnimation() {}
  }
  const loaded = loadModule(
    "src/hooks/modals/useOptionBottomSheet.ts",
    {
      "react-native": {
        Animated: {
          Value: AnimatedValue,
          timing: (value, options) => {
            timings.push(options);
            return {
              start(callback) {
                value.setValue(options.toValue);
                callback?.({ finished: true });
              },
              stop() {},
            };
          },
          parallel: (animations) => ({
            start(callback) {
              animations.forEach((animation) => animation.start());
              callback({ finished: true });
            },
            stop() {},
          }),
        },
        Easing: { out: (easing) => easing, cubic: "cubic" },
        Keyboard: {
          dismiss() {
            keyboardDismissals += 1;
          },
        },
        PanResponder: { create: (handlers) => ({ panHandlers: handlers }) },
      },
    },
    { Date: { now: () => now } },
  );
  const mounted = await mountHook(() =>
    loaded.useOptionBottomSheet({
      visible,
      onClose: () => {
        closed += 1;
      },
    }),
  );

  assert.equal(mounted.value.mounted, true);
  assert.equal(mounted.value.opacity.value, 1);
  assert.equal(mounted.value.translateY.value, 0);
  assert.equal(keyboardDismissals, 1);
  assert.equal(mounted.value.panHandlers.onStartShouldSetPanResponder(), true);
  assert.equal(
    mounted.value.panHandlers.onMoveShouldSetPanResponder(null, {
      dy: -30,
      dx: 0,
    }),
    false,
  );
  mounted.value.handleLayout({ nativeEvent: { layout: { height: 400 } } });
  mounted.value.panHandlers.onPanResponderGrant();
  now += 700;
  mounted.value.panHandlers.onPanResponderMove(null, { dy: 12 });
  now += 20;
  mounted.value.panHandlers.onPanResponderRelease(null, { dy: 12 });
  assert.equal(closed, 1);
  visible = false;
  await mounted.rerender();
  assert.equal(mounted.value.mounted, false);
  visible = true;
  await mounted.rerender();

  mounted.value.panHandlers.onPanResponderGrant();
  mounted.value.panHandlers.onPanResponderMove(null, { dy: 100 });
  now += 300;
  mounted.value.panHandlers.onPanResponderRelease(null, { dy: 100 });
  assert.equal(closed, 1);
  assert.equal(mounted.value.translateY.value, 0);
  assert.equal(timings.at(-1).duration, 180);
  assert.equal(timings.at(-1).easing, "cubic");

  mounted.value.panHandlers.onPanResponderGrant();
  mounted.value.panHandlers.onPanResponderMove(null, { dy: 201 });
  now += 300;
  mounted.value.panHandlers.onPanResponderRelease(null, { dy: 201 });
  assert.equal(closed, 2);

  await renderer.act(async () => mounted.value.handleClose());
  assert.equal(closed, 2);
  visible = false;
  await mounted.rerender();
  assert.equal(mounted.value.mounted, false);
  await mounted.unmount();
});

test("option sheet displays selection, blocks disabled choices, and closes from backdrop and system back", async () => {
  const selected = [];
  let closed = 0;
  const loaded = loadModule("src/components/ui/OptionBottomSheet.tsx", {
    "react-native": {
      ActivityIndicator: "ActivityIndicator",
      Animated: { View: "AnimatedView" },
      FlatList: (props) =>
        React.createElement(
          "List",
          null,
          props.data.length
            ? props.data.map((item) =>
                React.createElement(
                  React.Fragment,
                  { key: props.keyExtractor(item) },
                  props.renderItem({ item }),
                ),
              )
            : props.ListEmptyComponent,
        ),
      Modal: "Modal",
      Pressable: "Pressable",
      Text: "Text",
      View: "View",
    },
    "react-native-safe-area-context": {
      useSafeAreaInsets: () => ({ bottom: 24 }),
    },
    "lucide-react-native": { Check: "Icon", X: "Icon" },
    "@/src/constants/theme": {
      themeColors: { muted: "muted", primary: "primary" },
    },
    "@/src/hooks/modals/useOptionBottomSheet": {
      useOptionBottomSheet: (options) => ({
        mounted: true,
        opacity: 1,
        translateY: 0,
        panHandlers: { onStartShouldSetResponder: () => true },
        handleClose: options.onClose,
        handleLayout() {},
      }),
    },
  });
  let root;
  await renderer.act(async () => {
    root = renderer.create(
      React.createElement(loaded.OptionBottomSheet, {
        visible: true,
        title: "Select public market",
        items: [
          { id: 1, name: "Open", closed: false },
          { id: 2, name: "Closed", closed: true },
        ],
        selectedId: 1,
        onClose: () => {
          closed += 1;
        },
        onSelect: (option) => selected.push(option.id),
        keyExtractor: (option) => option.id,
        labelExtractor: (option) => option.name,
        isItemDisabled: (option) => option.closed,
      }),
    );
  });
  const dragSurfaces = root.root
    .findAllByType("View")
    .filter((view) => view.props.onStartShouldSetResponder);
  assert.equal(dragSurfaces.length, 2);
  assert.ok(dragSurfaces.every((view) => view.props.collapsable === false));
  assert.ok(
    dragSurfaces.every((view) => view.findAllByType("Pressable").length === 0),
  );
  const options = root.root.findAllByProps({ accessibilityRole: "radio" });
  assert.equal(options[0].props.accessibilityState.selected, true);
  assert.equal(options[1].props.disabled, true);
  options[1].props.onPress();
  options[0].props.onPress();
  assert.deepEqual(selected, [1]);
  root.root
    .findAllByProps({ accessibilityLabel: "Close Select public market" })[0]
    .props.onPress();
  root.root.findByType("Modal").props.onRequestClose();
  assert.equal(closed, 2);
  await renderer.act(async () => root.unmount());
});

test("public market selection rejects closed markets and closes after choosing an open market", async () => {
  const rows = [
    { id: 1, name: "Open", status: "open" },
    { id: 2, name: "Closed", status: "closed" },
  ];
  const loaded = loadModule(
    "src/features/app/vendor-application/useVendorApplicationForm.ts",
    {
      "react-native": { Alert: {} },
      "expo-router": { router: {} },
      "@/src/config/supabaseClient": {
        supabase: {
          from: () => ({
            select: () => ({
              order: async () => ({ data: rows, error: null }),
            }),
          }),
        },
      },
      "@/src/hooks/useAuth": { useAuth: () => ({ session: null, user: null }) },
    },
  );
  const mounted = await mountHook(loaded.useVendorApplicationForm);
  await renderer.act(async () => mounted.value.toggleMarketDropdown());
  await renderer.act(async () => mounted.value.handleMarketSelect(2));
  assert.equal(mounted.value.form.market_id, null);
  assert.equal(mounted.value.isMarketDropdownOpen, true);
  await renderer.act(async () => mounted.value.handleMarketSelect(1));
  assert.equal(mounted.value.form.market_id, 1);
  assert.equal(mounted.value.isMarketDropdownOpen, false);
  await mounted.unmount();
});
