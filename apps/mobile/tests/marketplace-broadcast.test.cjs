const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const typescript = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test("private marketplace refreshes coalesce and stop when the account changes", async () => {
  const channels = [];
  const removed = [];
  const refreshes = [];
  const changes = [];
  const timers = new Map();
  let appState;
  let root;

  const client = {
    channel(topic, options) {
      assert.equal(options.config.private, true);

      const channel = {
        topic,
        on(type, filter, listener) {
          assert.equal(type, "broadcast");
          assert.equal(filter.event, "changed");
          this.changed = listener;
          return this;
        },
        subscribe(listener) {
          this.status = listener;
          return this;
        },
      };

      channels.push(channel);
      return channel;
    },
    async removeChannel(channel) {
      removed.push(channel.topic);
    },
  };
  const appStateMock = {
    addEventListener(event, listener) {
      assert.equal(event, "change");
      appState = listener;
      return { remove: () => (appState = undefined) };
    },
  };
  const flush = () => {
    for (const [key, run] of timers) {
      timers.delete(key);
      run();
    }
  };
  const source = typescript.transpileModule(
    fs.readFileSync(
      path.join(
        __dirname,
        "../../../packages/native-notifications/src/useMarketplaceBroadcast.ts",
      ),
      "utf8",
    ),
    { compilerOptions: { module: typescript.ModuleKind.CommonJS } },
  ).outputText;
  const exports = {};

  vm.runInNewContext(source, {
    exports,
    require: (name) => (name === "react" ? React : { AppState: appStateMock }),
    setTimeout: (run) => {
      const key = Symbol();
      timers.set(key, run);
      return key;
    },
    clearTimeout: (key) => timers.delete(key),
  });

  function Probe({ userId }) {
    exports.useMarketplaceBroadcast(client, "vendor", userId, (change) => {
      refreshes.push(userId);
      changes.push(change && JSON.parse(JSON.stringify(change)));
    });
    return null;
  }

  await renderer.act(async () => {
    root = renderer.create(React.createElement(Probe, { userId: "first" }));
  });

  const first = channels[0];
  assert.equal(first.topic, "marketplace:vendor:first");
  first.status("SUBSCRIBED");
  first.changed({ payload: { detailIds: [1] } });
  flush();
  assert.deepEqual(refreshes, ["first"]);
  assert.deepEqual(changes, [undefined]);

  first.changed({ payload: { detailIds: [2, 3, "4", -5] } });
  first.changed({ payload: { detailIds: [3, 6], pendingCountChanged: true } });
  flush();
  assert.deepEqual(changes[1], {
    detailIds: [2, 3, 6],
    pendingCountChanged: true,
    allDetails: false,
  });

  appState("background");
  flush();
  assert.equal(refreshes.length, 2);
  appState("active");
  flush();
  assert.deepEqual(refreshes, ["first", "first", "first"]);

  first.changed({ payload: { detailIds: [7] } });
  await renderer.act(async () => {
    root.update(React.createElement(Probe, { userId: "second" }));
  });
  first.changed({ payload: { detailIds: [8] } });
  flush();
  assert.equal(refreshes.length, 3);

  const second = channels[1];
  assert.equal(second.topic, "marketplace:vendor:second");
  second.status("SUBSCRIBED");
  flush();
  assert.deepEqual(refreshes, ["first", "first", "first", "second"]);

  await renderer.act(async () => root.unmount());
  assert.deepEqual(removed, [first.topic, second.topic]);
  assert.equal(appState, undefined);
});
