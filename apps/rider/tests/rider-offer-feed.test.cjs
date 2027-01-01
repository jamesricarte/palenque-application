const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const typescript = require("typescript");

const source = path.resolve(
  __dirname,
  "../../../packages/native-notifications/src/riderOffers.ts",
);
const { outputText } = typescript.transpileModule(readFileSync(source, "utf8"), {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
});

function createOfferFeed(now) {
  const storage = new Map();
  const exports = {};

  vm.runInNewContext(outputText, {
    exports,
    Date: class extends Date {
      static now() {
        return now;
      }
    },
    require(module) {
      assert.equal(module, "./storage");

      return {
        notificationStorage: {
          get: async (key) => storage.get(key),
          set: async (key, value) => storage.set(key, value),
        },
      };
    },
  });

  return { storage, ...exports };
}

function createClient(offers) {
  const cursors = [];

  return {
    cursors,
    from(table) {
      assert.equal(table, "notifications");

      let afterId;
      let earliestCreation;
      let pageSize;
      const query = {
        select: () => query,
        eq: () => query,
        gt(column, cursor) {
          assert.equal(column, "id");
          cursors.push(cursor);
          afterId = cursor;
          return query;
        },
        is(column, value) {
          assert.equal(column, "read_at");
          assert.equal(value, null);
          return query;
        },
        gte(column, value) {
          assert.equal(column, "created_at");
          earliestCreation = Date.parse(value);
          return query;
        },
        order(column, options) {
          assert.equal(column, "id");
          assert.equal(options.ascending, true);
          return query;
        },
        limit(limit) {
          pageSize = limit;
          return query;
        },
        async abortSignal() {
          return {
            data: offers
              .filter((offer) =>
                offer.id > afterId &&
                offer.read_at == null &&
                Date.parse(offer.created_at) >= earliestCreation,
              )
              .sort((left, right) => left.id - right.id)
              .slice(0, pageSize),
          };
        },
      };

      return query;
    },
  };
}

test("Rider offers ignore the legacy cutoff and show a newly created offer with a reused ID", async () => {
  const now = Date.parse("2027-01-01T12:10:00Z");
  const feed = createOfferFeed(now);
  const original = { id: 7, created_at: "2027-01-01T12:01:00Z" };
  const afterReset = { id: 7, created_at: "2027-01-01T12:09:00Z" };
  const expired = { id: 161, created_at: "2027-01-01T11:50:00Z" };
  const userId = "rider-account";

  feed.storage.set(`notifications.seen.${userId}.rider`, "161");
  await feed.saveSeenRiderOffers(
    userId,
    new Set([feed.getRiderOfferKey(original), feed.getRiderOfferKey(expired)]),
  );

  const cutoff = feed.riderOfferCutoff();
  const seen = await feed.readSeenRiderOffers(userId, new Set(), cutoff);
  const client = createClient([afterReset]);
  const result = await feed.findUnseenRiderOffer(
    client,
    userId,
    seen,
    cutoff,
    new AbortController().signal,
  );

  assert.deepEqual([...seen], [feed.getRiderOfferKey(original)]);
  assert.equal(result, afterReset);
  assert.deepEqual(client.cursors, [0]);
});

test("the rider feed skips an entire page of seen offers and selects the oldest unseen one", async () => {
  const now = Date.parse("2027-01-01T12:10:00Z");
  const feed = createOfferFeed(now);
  const userId = "rider-account";
  const offers = Array.from({ length: 25 }, (_, index) => ({
    id: index + 1,
    created_at: "2027-01-01T12:09:00Z",
  }));
  const cutoff = feed.riderOfferCutoff();
  const client = createClient(offers);
  const seen = await feed.readSeenRiderOffers(
    userId,
    new Set(offers.slice(0, 22).map(feed.getRiderOfferKey)),
    cutoff,
  );
  const result = await feed.findUnseenRiderOffer(
    client,
    userId,
    seen,
    cutoff,
    new AbortController().signal,
  );

  assert.equal(result, offers[22]);
  assert.deepEqual(client.cursors, [0, 20]);
});
