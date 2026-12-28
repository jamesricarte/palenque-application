const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const typescript = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test("filter transitions handle direction, interruption, and reduced motion", () => {
  let reducedMotion = false;
  const animations = [];
  class Value {
    constructor(value) {
      this.value = value;
    }
  }
  const Animated = {
    Value,
    add: (progress, distance) => ({ progress, distance }),
    timing(progress, options) {
      const animation = { progress, options, stopped: false };
      animations.push(animation);
      return {
        start(callback) {
          animation.callback = callback;
        },
        stop() {
          animation.stopped = true;
        },
      };
    },
  };
  const mocks = {
    react: React,
    "react-native": {
      Animated,
      Easing: { bezier: () => "ease", out: () => "settling", cubic: "cubic" },
      Platform: { OS: "android" },
      PanResponder: { create: () => ({ panHandlers: {} }) },
    },
    "./useReducedMotion": { useReducedMotion: () => reducedMotion },
    "./useFilterSwipe": {
      useFilterSwipe: () => ({ excludeSwipe() {}, panHandlers: {} }),
    },
  };
  const loaded = { exports: {} };
  const filename = path.join(
    __dirname,
    "../../../packages/native-ui/src/useFilterTransition.ts",
  );
  const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: typescript.ModuleKind.CommonJS },
  }).outputText;
  vm.runInNewContext(source, {
    module: loaded,
    exports: loaded.exports,
    require: (name) => mocks[name],
  });
  const { useFilterTransition } = loaded.exports;
  const filterKeys = ["all", "pending", "ready"];
  let result;
  function Harness({ filter, index }) {
    result = useFilterTransition(
      {
        filterKeys,
        selectedKey: filter,
        selectedIndex: index,
        onSelectFilter() {},
      },
      filter,
    );
    return null;
  }
  let tree;
  renderer.act(() => {
    tree = renderer.create(
      React.createElement(Harness, { filter: "all", index: 0 }),
    );
  });
  renderer.act(() =>
    result.onLayout({ nativeEvent: { layout: { width: 300 } } }),
  );
  assert.equal(result.panel, undefined);
  renderer.act(() =>
    tree.update(React.createElement(Harness, { filter: "ready", index: 2 })),
  );
  assert.equal(result.panel.key, "all");
  assert.equal(result.currentOffset.distance, 300);
  assert.equal(result.panelOffset.value, 0);
  assert.equal(animations[0].options.toValue, -300);
  assert.equal(animations[0].options.duration, 300);
  assert.equal(animations[0].options.useNativeDriver, false);
  renderer.act(() =>
    tree.update(React.createElement(Harness, { filter: "pending", index: 1 })),
  );
  assert.equal(animations[0].stopped, true);
  assert.equal(result.panel.key, "ready");
  assert.equal(result.currentOffset.distance, -300);
  assert.equal(animations[1].options.toValue, 300);
  renderer.act(() => animations[0].callback({ finished: true }));
  assert.equal(result.panel.key, "ready");
  renderer.act(() => animations[1].callback({ finished: true }));
  assert.equal(result.panel, undefined);
  reducedMotion = true;
  renderer.act(() =>
    tree.update(React.createElement(Harness, { filter: "all", index: 0 })),
  );
  assert.equal(result.panel, null);
  assert.equal(animations.length, 2);
  renderer.act(() => tree.unmount());
});

test("filter strip centers, cancels stale recentering, and respects reduced motion", () => {
  let reducedMotion = false;
  const timers = [];
  const setTimer = (callback, ms) => {
    const timer = { callback, ms, cancelled: false };
    timers.push(timer);
    return timer;
  };
  const clearTimer = (timer) => {
    timer.cancelled = true;
  };
  const mocks = {
    react: React,
    "./useReducedMotion": { useReducedMotion: () => reducedMotion },
  };
  const loaded = { exports: {} };
  const filename = path.join(
    __dirname,
    "../../../packages/native-ui/src/useFilterStrip.ts",
  );
  const source = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: typescript.ModuleKind.CommonJS },
  }).outputText;
  vm.runInNewContext(source, {
    module: loaded,
    exports: loaded.exports,
    require: (name) => mocks[name],
    setTimeout: setTimer,
    clearTimeout: clearTimer,
  });
  const { useFilterStrip } = loaded.exports;
  let result;
  function Harness({ selected }) {
    result = useFilterStrip(selected);
    return null;
  }
  let tree;
  renderer.act(() => {
    tree = renderer.create(React.createElement(Harness, { selected: "all" }));
  });
  const scrolls = [];
  result.scrollRef.current = { scrollTo: (value) => scrolls.push(value) };
  result.onViewportLayout({ nativeEvent: { layout: { width: 200 } } });
  result.onContentSizeChange(500);
  result.onFilterLayout("all", {
    nativeEvent: { layout: { x: 0, width: 80 } },
  });
  result.onFilterLayout("ready", {
    nativeEvent: { layout: { x: 350, width: 100 } },
  });
  result.onFilterLayout("middle", {
    nativeEvent: { layout: { x: 80, width: 80 } },
  });
  result.onFilterLayout("pending", {
    nativeEvent: { layout: { x: 160, width: 80 } },
  });
  assert.equal(scrolls[0].x, 0);
  assert.equal(scrolls[0].animated, false);
  renderer.act(() =>
    tree.update(React.createElement(Harness, { selected: "ready" })),
  );
  assert.equal(scrolls.length, 1);
  assert.equal(timers[0].ms, 420);
  renderer.act(() => timers[0].callback());
  assert.equal(scrolls[1].x, 300);
  assert.equal(scrolls[1].animated, true);
  renderer.act(() =>
    tree.update(React.createElement(Harness, { selected: "middle" })),
  );
  renderer.act(() =>
    tree.update(React.createElement(Harness, { selected: "pending" })),
  );
  assert.equal(timers[1].cancelled, true);
  renderer.act(() => timers[2].callback());
  assert.equal(scrolls[2].x, 100);
  renderer.act(() =>
    tree.update(React.createElement(Harness, { selected: "ready" })),
  );
  result.onScrollBeginDrag();
  assert.equal(timers[3].cancelled, true);
  reducedMotion = true;
  renderer.act(() =>
    tree.update(React.createElement(Harness, { selected: "middle" })),
  );
  assert.equal(scrolls[3].x, 20);
  assert.equal(scrolls[3].animated, false);
  renderer.act(() => tree.unmount());
});
