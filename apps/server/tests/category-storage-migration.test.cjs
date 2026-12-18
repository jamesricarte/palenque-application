const assert = require("node:assert/strict");
const test = require("node:test");
const image = Buffer.from("preserved category image bytes");
const sourcePath = "category-images/Seafood.png";
const destinationPath = "category-images/7/7.png";
const { createLocalProject } = require("./storage-migration-fixture.cjs")({
  scriptFilename: "migrate-category-storage.mjs",
  tableName: "categories",
  image,
  sourcePath,
  defaultRecords: [{ id: 7, name: "Seafood", image_path: sourcePath }],
});

test("migration verifies destination bytes before updating paths and deletes shared originals after all references move", async () => {
  const project = createLocalProject([
    { id: 7, name: "Seafood", image_path: sourcePath },
    { id: 8, name: "Other seafood", image_path: sourcePath },
  ]);

  await project.run();

  assert.equal(project.state.records[0].image_path, destinationPath);
  assert.equal(project.state.records[1].image_path, "category-images/8/8.png");
  assert.deepEqual(project.state.files.get(destinationPath), image);
  assert.deepEqual(project.state.files.get("category-images/8/8.png"), image);
  assert.equal(project.state.files.has(sourcePath), false);
  assert.ok(
    project.state.operations.indexOf(`download:${destinationPath}`) <
      project.state.operations.indexOf("update:7"),
  );
  assert.ok(
    project.state.operations.indexOf("update:8") <
      project.state.operations.indexOf(`remove:${sourcePath}`),
  );
});

test("interrupted source cleanup resumes with the saved hash without another upload or changing the category reference", async () => {
  const project = createLocalProject();

  project.state.failCleanup = true;
  await assert.rejects(project.run(), /rerun to finish source cleanup/);
  assert.equal(project.state.records[0].image_path, destinationPath);
  assert.equal(project.state.files.has(sourcePath), true);
  project.state.failCleanup = false;
  await project.run();
  await project.run();

  assert.equal(project.state.files.has(sourcePath), false);
  assert.deepEqual(project.state.files.get(destinationPath), image);
  assert.equal(
    project.state.operations.filter((operation) => operation.startsWith("upload:")).length,
    1,
  );
});

test("a conflicting destination retains the source image and original database path", async () => {
  const project = createLocalProject();

  project.state.files.set(destinationPath, Buffer.from("different image"));
  await assert.rejects(project.run(), /image verification failed/);

  assert.equal(project.state.records[0].image_path, sourcePath);
  assert.deepEqual(project.state.files.get(sourcePath), image);
  assert.equal(
    project.state.operations.some((operation) => /^(upload|update|remove):/.test(operation)),
    false,
  );
});

test("a resumed migration reports both missing files without dereferencing a missing source", async () => {
  const project = createLocalProject();

  project.state.failCleanup = true;
  await assert.rejects(project.run(), /rerun to finish source cleanup/);
  project.state.files.clear();
  await assert.rejects(project.run(), /Both source and destination images are missing/);

  assert.equal(project.state.records[0].image_path, destinationPath);
});
