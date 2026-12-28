const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const typescript = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const sourceRoot = path.join(__dirname, "../../../packages/native-ui/src");
const filterKeys = ["All", "Pending", "Preparing", "Ready"];
const viewportWidth = 320;
const touch = { nativeEvent: { target: 1, touches: [{}] } };

const gesture = (deltaX, deltaY = 0, velocityX = 0, touches = 1) => ({
  dx: deltaX,
  dy: deltaY,
  vx: velocityX,
  vy: 0,
  numberActiveTouches: touches,
});

const loadNativeUI = (native) => {
  const modules = new Map();

  const load = (name) => {
    const resolved = [".ts", ".tsx"]
      .map((extension) => path.join(sourceRoot, name + extension))
      .find((filename) => fs.existsSync(filename));
    assert.ok(resolved, `Missing native UI module ${name}`);

    if (modules.has(resolved)) return modules.get(resolved).exports;

    const module = { exports: {} };
    modules.set(resolved, module);

    const source = typescript.transpileModule(
      fs.readFileSync(resolved, "utf8"),
      {
        compilerOptions: {
          module: typescript.ModuleKind.CommonJS,
          jsx: typescript.JsxEmit.ReactJSX,
        },
      },
    ).outputText;

    vm.runInNewContext(source, {
      module,
      exports: module.exports,
      require(dependency) {
        if (dependency === "react-native") return native;
        if (dependency.startsWith("./")) return load(dependency.slice(2));

        return require(dependency);
      },
    });

    return module.exports;
  };

  return load("index");
};

const setup = async (
  context,
  { initial = "Pending", reducedMotion = false } = {},
) => {
  const animations = [];
  const requests = [];
  const selections = [];
  const responders = [];

  class Value {
    constructor(value) {
      this.value = value;
    }

    setValue(value) {
      this.value = value;
    }

    stopAnimation(callback) {
      callback?.(this.value);
    }

    interpolate(config) {
      return { source: this, ...config };
    }
  }

  const native = {
    AccessibilityInfo: {
      addEventListener: () => ({ remove() {} }),
      isReduceMotionEnabled: async () => reducedMotion,
    },
    Animated: {
      Value,
      View: "AnimatedView",
      add: (value, offset) => ({ value, offset }),
      timing(value, options) {
        const animation = { value, options, stopped: false };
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
    },
    Easing: { bezier: () => "easing", out: () => "settling", cubic: "cubic" },
    FlatList: "FlatList",
    PanResponder: {
      create(handlers) {
        responders.push(handlers);

        return { panHandlers: handlers };
      },
    },
    Platform: { OS: "android" },
    StyleSheet: {
      absoluteFill: {},
      absoluteFillObject: {},
      create: (styles) => styles,
    },
    View: "View",
  };

  const { FilterTransition, FilterPanelList, FilterSwipeExclusion } =
    loadNativeUI(native);
  let tree;
  let select;
  let activeFilter;

  function List({ filter, preview }) {
    return React.createElement(FilterPanelList, {
      testID: filter,
      data: [],
      onEndReached: () => requests.push({ filter, preview }),
      renderItem: () => null,
    });
  }

  function Screen() {
    const [selected, setSelected] = React.useState(initial);
    select = setSelected;
    activeFilter = selected;

    return React.createElement(
      FilterTransition,
      {
        filterKeys,
        selectedKey: selected,
        selectedIndex: filterKeys.indexOf(selected),
        onSelectFilter(filter) {
          selections.push(filter);
          setSelected(filter);
        },
        preview: React.createElement(List, {
          filter: "preview",
          preview: true,
        }),
      },
      React.createElement(List, { filter: selected, preview: false }),
      React.createElement(
        FilterSwipeExclusion,
        null,
        React.createElement("Switch", { testID: "availability" }),
      ),
    );
  }

  await renderer.act(async () => {
    tree = renderer.create(React.createElement(Screen));
  });
  context.after(() => renderer.act(() => tree.unmount()));

  renderer.act(() => {
    tree.root
      .findAllByType("View")
      .find(({ props }) => props.onLayout)
      .props.onLayout({ nativeEvent: { layout: { width: viewportWidth } } });
  });

  let capturedDistance = 0;

  const handlers = () => responders.at(-1);
  const captures = (movement, event = touch) =>
    (
      handlers().onMoveShouldSetPanResponderCapture ??
      handlers().onMoveShouldSetPanResponder
    )(event, movement);
  const touchStart = () => {
    const responder = handlers();
    return (
      (
        responder.onStartShouldSetPanResponderCapture ??
        responder.onStartShouldSetPanResponder
      )?.(touch, gesture(0)) ?? false
    );
  };
  const afterGrant = (movement) => ({
    ...movement,
    dx: movement.dx - capturedDistance,
  });
  const start = (movement) => {
    touchStart();
    capturedDistance = Math.sign(movement.dx) * 16;
    const captured = captures(gesture(capturedDistance));
    if (!captured) return false;

    const responder = handlers();

    renderer.act(() => {
      responder.onPanResponderGrant(touch, gesture(0));
      responder.onPanResponderMove(touch, afterGrant(movement));
    });

    return true;
  };
  const release = (movement) => {
    renderer.act(() =>
      handlers().onPanResponderRelease(touch, {
        ...afterGrant(movement),
        numberActiveTouches: 0,
      }),
    );
  };
  const terminate = (movement) => {
    renderer.act(() =>
      handlers().onPanResponderTerminate(touch, afterGrant(movement)),
    );
  };
  const flushAnimations = () => {
    for (const animation of animations) {
      if (animation.stopped || animation.ended || !animation.callback) continue;

      animation.ended = true;
      animation.value.setValue(animation.options.toValue);
      renderer.act(() => animation.callback({ finished: true }));
    }
  };

  return {
    activeOffset: () =>
      tree.root.findAllByType("AnimatedView").at(-1).props.style[1]
        ?.transform[0].translateX,
    animations,
    captures,
    findList: (filter) =>
      tree.root
        .findAllByType("FlatList")
        .find(({ props }) => props.testID === filter),
    flushAnimations,
    release,
    requests,
    selections,
    start,
    tap: (filter) => renderer.act(() => select(filter)),
    terminate,
    touchStart,
    tree,
    get selected() {
      return activeFilter;
    },
  };
};

test("filter swipe claims horizontal drags while leaving taps and vertical or multi-touch motion alone", async (context) => {
  const motion = await setup(context);
  assert.equal(motion.touchStart(), false);
  assert.equal(motion.captures(gesture(5, 1)), false);
  assert.equal(motion.captures(gesture(30, 110)), false);
  assert.equal(motion.captures(gesture(-120, 2)), false);
  motion.touchStart();
  assert.equal(motion.captures(gesture(-80, 0, 0, 2)), false);
  assert.equal(motion.captures(gesture(-35, 4)), true);
  assert.equal(motion.captures(gesture(35, 4)), true);
});

test("filter swipe previews an inert neighbor and commits exactly one adjacent filter in either direction", async (context) => {
  const motion = await setup(context);

  assert.equal(motion.start(gesture(-160)), true);
  assert.equal(motion.selected, "Pending");
  const preview = motion.findList("preview");
  assert.ok(preview);
  renderer.act(() => preview.props.onEndReached?.({ distanceFromEnd: 0 }));
  assert.deepEqual(motion.requests, []);

  const [previewPanel] = motion.tree.root.findAllByType("AnimatedView");
  const activeOffset = motion.activeOffset();
  const previewOffset = previewPanel.props.style[1].transform[0].translateX;
  assert.equal(activeOffset.value, -160);
  assert.equal(previewOffset.value.value + previewOffset.offset, 160);
  assert.equal(previewPanel.props.pointerEvents, "none");
  assert.equal(previewPanel.props.accessibilityElementsHidden, true);

  motion.release(gesture(-160));
  assert.equal(motion.animations.at(-1).value, activeOffset);
  assert.equal(motion.animations.at(-1).options.useNativeDriver, false);
  motion.flushAnimations();
  assert.equal(motion.selected, "Preparing");
  assert.deepEqual(motion.selections, ["Preparing"]);

  assert.equal(motion.start(gesture(80)), true);
  const reverseOffset = motion.activeOffset();
  const [reversePanel] = motion.tree.root.findAllByType("AnimatedView");
  const reversePreviewOffset =
    reversePanel.props.style[1].transform[0].translateX;
  assert.equal(reverseOffset.value, 80);
  assert.equal(reversePreviewOffset.value, reverseOffset);
  assert.equal(reversePreviewOffset.offset, -viewportWidth);
  assert.ok(motion.findList("Pending"));
  motion.release(gesture(450));
  motion.flushAnimations();
  assert.equal(motion.selected, "Pending");
  assert.deepEqual(motion.selections, ["Preparing", "Pending"]);
});

test("short and terminated swipes snap back, while a deliberate flick selects a neighbor", async (context) => {
  const motion = await setup(context);

  assert.equal(motion.start(gesture(-55)), true);
  motion.release(gesture(-55));
  assert.equal(motion.animations.at(-1).options.toValue, 0);
  motion.flushAnimations();
  assert.equal(motion.selected, "Pending");
  assert.deepEqual(motion.selections, []);
  assert.equal(motion.findList("preview"), undefined);

  motion.start(gesture(180));
  motion.terminate(gesture(180));
  assert.equal(motion.animations.at(-1).options.toValue, 0);
  motion.flushAnimations();
  assert.equal(motion.selected, "Pending");
  assert.deepEqual(motion.selections, []);

  motion.start(gesture(-34));
  motion.release(gesture(-34, 0, -0.7));
  motion.flushAnimations();
  assert.equal(motion.selected, "Preparing");
  assert.deepEqual(motion.selections, ["Preparing"]);
});

test("swipes past either endpoint resist, snap back, and never wrap around", async (context) => {
  const motion = await setup(context, { initial: "All" });
  const resistanceLimit = viewportWidth * 0.12;

  assert.equal(motion.start(gesture(180)), true);
  assert.equal(motion.activeOffset().value, resistanceLimit);
  assert.equal(motion.findList("preview"), undefined);
  motion.release(gesture(180));
  assert.equal(motion.animations.at(-1).options.toValue, 0);
  motion.flushAnimations();
  assert.equal(motion.selected, "All");
  assert.equal(motion.activeOffset(), undefined);

  motion.tap("Ready");
  motion.flushAnimations();
  assert.equal(motion.start(gesture(-180)), true);
  assert.equal(motion.activeOffset().value, -resistanceLimit);
  assert.equal(motion.findList("preview"), undefined);
  motion.release(gesture(-180));
  assert.equal(motion.animations.at(-1).options.toValue, 0);
  motion.flushAnimations();
  assert.equal(motion.selected, "Ready");
  assert.equal(motion.activeOffset(), undefined);
  assert.deepEqual(motion.selections, []);
});

test("tapping a filter supersedes an active drag and later swipes still work", async (context) => {
  const motion = await setup(context);

  motion.start(gesture(-160));
  motion.tap("Ready");
  motion.release(gesture(-160));
  motion.flushAnimations();
  assert.equal(motion.selected, "Ready");
  assert.deepEqual(motion.selections, []);

  motion.start(gesture(145));
  motion.release(gesture(145));
  motion.flushAnimations();
  assert.equal(motion.selected, "Preparing");
  assert.deepEqual(motion.selections, ["Preparing"]);
});

test("a drag beginning on an excluded availability switch stays with the switch", async (context) => {
  const motion = await setup(context);
  const exclusion = motion.tree.root
    .findAllByType("View")
    .find(({ props }) => props.onTouchStart && props.onTouchEnd);
  assert.ok(exclusion);

  assert.equal(motion.touchStart(), false);
  renderer.act(() => exclusion.props.onTouchStart(touch));
  assert.equal(motion.captures(gesture(-80, 1)), false);
  renderer.act(() => exclusion.props.onTouchEnd(touch));
  assert.equal(motion.touchStart(), false);
  assert.equal(motion.captures(gesture(-80, 1)), true);
});

test("reduced motion keeps swipe selection without sliding or scheduling animations", async (context) => {
  const motion = await setup(context, { reducedMotion: true });

  assert.equal(motion.start(gesture(-140)), true);
  assert.equal(motion.selected, "Pending");
  assert.equal(motion.findList("preview"), undefined);
  motion.release(gesture(-140));
  assert.equal(motion.selected, "Preparing");
  assert.deepEqual(motion.selections, ["Preparing"]);
  assert.equal(motion.animations.length, 0);
});
