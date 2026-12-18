const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const filesystem = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const scriptFilename = path.resolve(
  __dirname,
  "../scripts/restore-local-storage.mjs",
);
const script = readFileSync(scriptFilename, "utf8")
  .replace(/^import .*;\n/gm, "")
  .replaceAll("import.meta.dirname", "scriptDirectory");

async function createRestoreFixture(context) {
  const projectDirectory = await filesystem.mkdtemp(
    path.join(os.tmpdir(), "palenque-storage-restore-"),
  );
  const assetsDirectory = path.join(
    projectDirectory,
    "supabase/storage-assets",
  );
  const imageFiles = new Map([
    [
      "products/product-images/vendor-3/example.jpg",
      Buffer.from("product image bytes"),
    ],
    [
      "users/profile-images/account-1/new-photo.jpeg",
      Buffer.from("profile image bytes"),
    ],
    [
      "users/profile-images/account-2/new-photo.webp",
      Buffer.from("webp image bytes"),
    ],
  ]);
  const restoredFiles = new Map();
  const uploads = [];
  const state = { buckets: ["products", "users"], corruptDownload: false };

  context.after(() =>
    filesystem.rm(projectDirectory, { recursive: true, force: true }),
  );

  for (const [filename, content] of imageFiles) {
    const destination = path.join(assetsDirectory, filename);

    await filesystem.mkdir(path.dirname(destination), { recursive: true });
    await filesystem.writeFile(destination, content);
  }

  const client = {
    storage: {
      async listBuckets() {
        return { data: state.buckets.map((name) => ({ name })), error: null };
      },
      from(bucketName) {
        return {
          async upload(objectPath, content, options) {
            const filename = `${bucketName}/${objectPath}`;

            uploads.push({ filename, ...options });
            restoredFiles.set(filename, Buffer.from(content));

            return { error: null };
          },
          async download(objectPath) {
            const filename = `${bucketName}/${objectPath}`;
            const content = state.corruptDownload
              ? Buffer.from("different bytes")
              : restoredFiles.get(filename);

            return { data: new Blob([content]), error: null };
          },
        };
      },
    },
  };

  const run = async (localUrl = "http://127.0.0.1:54321") => {
    const bindings = {
      createHash,
      readFile: filesystem.readFile,
      readdir: filesystem.readdir,
      stat: filesystem.stat,
      basename: path.basename,
      join: path.join,
      relative: path.relative,
      sep: path.sep,
      scriptDirectory: path.join(projectDirectory, "apps/server/scripts"),
      parseArgs: () => ({ values: { "dry-run": false, help: false } }),
      createClient: () => client,
      parseEnv: () => ({}),
      process: {
        env: {
          LOCAL_SUPABASE_URL: localUrl,
          LOCAL_SUPABASE_SERVICE_ROLE_KEY: "local-test-key",
        },
      },
      console: { log() {} },
      Buffer,
      URL,
    };

    await new AsyncFunction(...Object.keys(bindings), script)(
      ...Object.values(bindings),
    );
  };

  return { imageFiles, restoredFiles, uploads, state, run };
}

test("restore uploads and verifies nested product and profile images into empty storage and supports reruns", async (context) => {
  const fixture = await createRestoreFixture(context);

  await fixture.run();
  await fixture.run();

  assert.deepEqual(fixture.restoredFiles, fixture.imageFiles);
  assert.equal(fixture.uploads.length, 6);
  assert.deepEqual(fixture.uploads.slice(0, 3), [
    {
      filename: "products/product-images/vendor-3/example.jpg",
      contentType: "image/jpeg",
      upsert: true,
    },
    {
      filename: "users/profile-images/account-1/new-photo.jpeg",
      contentType: "image/jpeg",
      upsert: true,
    },
    {
      filename: "users/profile-images/account-2/new-photo.webp",
      contentType: "image/webp",
      upsert: true,
    },
  ]);
});

test("restore requires seeded buckets before uploading any image", async (context) => {
  const fixture = await createRestoreFixture(context);

  fixture.state.buckets = ["users"];

  await assert.rejects(fixture.run(), /missing storage buckets: products/);
  assert.deepEqual(fixture.uploads, []);
});

test("restore rejects changed image bytes during verification", async (context) => {
  const fixture = await createRestoreFixture(context);

  fixture.state.corruptDownload = true;

  await assert.rejects(
    fixture.run(),
    /Verification failed for products\/product-images/,
  );
});

test("restore rejects a hosted endpoint before uploading images", async (context) => {
  const fixture = await createRestoreFixture(context);

  await assert.rejects(
    fixture.run("https://example.supabase.co"),
    /must point to localhost/,
  );
  assert.deepEqual(fixture.uploads, []);
});
