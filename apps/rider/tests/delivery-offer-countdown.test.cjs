const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const typescript = require("typescript");

const source = path.resolve(
  __dirname,
  "../src/features/notifications/hooks/modals/useDeliveryOfferCountdown.ts",
);
const { outputText } = typescript.transpileModule(readFileSync(source, "utf8"), {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
});

function createCountdown() {
  let now = 0;
  let timeout;
  let cleanup;
  let seconds;
  let minimizations = 0;
  let clock;
  const exports = {};
  const minimize = () => {
    minimizations += 1;
  };

  vm.runInNewContext(outputText, {
    exports,
    Date: { now: () => now },
    setTimeout(callback, delay) {
      timeout = { callback, time: now + delay };
      return timeout;
    },
    clearTimeout(timer) {
      if (timeout === timer) timeout = undefined;
    },
    require(name) {
      assert.equal(name, "react");

      return {
        useRef(initial) {
          clock ??= { current: initial };
          return clock;
        },
        useState(initial) {
          seconds ??= initial;
          return [seconds, (value) => (seconds = value)];
        },
        useEffect(effect) {
          cleanup?.();
          cleanup = effect();
        },
      };
    },
  });

  return {
    render: (visible, processing = false, paused = false) =>
      exports.useDeliveryOfferCountdown(visible, processing, minimize, paused),
    advance(milliseconds) {
      const end = now + milliseconds;

      while (timeout && timeout.time <= end) {
        now = timeout.time;
        const current = timeout;
        timeout = undefined;
        current.callback();
      }

      now = end;
    },
    get seconds() {
      return seconds;
    },
    get minimizations() {
      return minimizations;
    },
  };
}

test("a delivery offer minimizes once after ten seconds on screen", () => {
  const countdown = createCountdown();

  countdown.render(true);
  assert.equal(countdown.seconds, 10);

  countdown.advance(9_999);
  assert.equal(countdown.seconds, 1);
  assert.equal(countdown.minimizations, 0);

  countdown.advance(1);
  assert.equal(countdown.seconds, 0);
  assert.equal(countdown.minimizations, 1);

  countdown.advance(10_000);
  assert.equal(countdown.minimizations, 1);
});

test("a request received in the background gets its countdown on display", () => {
  const countdown = createCountdown();

  countdown.render(false);
  countdown.advance(15_000);
  assert.equal(countdown.minimizations, 0);

  countdown.render(true);
  countdown.advance(4_000);
  countdown.render(false);
  countdown.advance(7_000);
  assert.equal(countdown.minimizations, 0);

  countdown.render(true);
  assert.equal(countdown.minimizations, 1);
});

test("the modal stays open while the rider is responding", () => {
  const countdown = createCountdown();

  countdown.render(true);
  countdown.advance(9_000);
  countdown.render(true, true);
  countdown.advance(15_000);
  assert.equal(countdown.minimizations, 0);

  countdown.render(true);
  assert.equal(countdown.seconds, 10);
});

test("confirmation pauses the countdown and cancellation resumes its remaining time", () => {
  const countdown = createCountdown();

  countdown.render(true);
  countdown.advance(6_500);
  countdown.render(true, false, true);
  countdown.advance(15_000);
  assert.equal(countdown.seconds, 4);
  assert.equal(countdown.minimizations, 0);

  countdown.render(true);
  countdown.advance(3_499);
  assert.equal(countdown.minimizations, 0);

  countdown.advance(1);
  assert.equal(countdown.minimizations, 1);
});
