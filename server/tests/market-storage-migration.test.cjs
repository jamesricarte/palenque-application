const assert = require("node:assert/strict");
const test = require("node:test");
const image = Buffer.from("preserved market image bytes");
const sourcePath = "market-images/1/legazpi.jpg";
const destinationPath = "market-images/1/1.jpg";
const { createLocalProject } = require("./storage-migration-fixture.cjs")({
  scriptFilename: "migrate-market-storage.mjs",
  tableName: "markets",
  image,
  sourcePath,
  defaultRecords: [{ id: 1, name: "Legazpi City", image_path: sourcePath }],
});

test("market migration verifies unchanged bytes before updating paths and removes shared originals after all references move", async () => {
  const project = createLocalProject([
    { id: 1, name: "Legazpi City", image_path: sourcePath },
    { id: 2, name: "New Albay", image_path: sourcePath },
  ]);

  await project.run();

  assert.equal(project.state.records[0].image_path, destinationPath);
  assert.equal(project.state.records[1].image_path, "market-images/2/2.jpg");
  assert.deepEqual(project.state.files.get(destinationPath), image);
  assert.deepEqual(project.state.files.get("market-images/2/2.jpg"), image);
  assert.equal(project.state.files.has(sourcePath), false);
  assert.ok(
    project.state.operations.indexOf(`download:${destinationPath}`) <
      project.state.operations.indexOf("update:1"),
  );
  assert.ok(
    project.state.operations.indexOf("update:2") <
      project.state.operations.indexOf(`remove:${sourcePath}`),
  );
});

test("market cleanup resumes after interruption and subsequent runs do not upload again", async () => {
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
    project.state.operations.filter((operation) =>
      operation.startsWith("upload:"),
    ).length,
    1,
  );
});

test("market destination hash conflicts preserve the original image and database path", async () => {
  const project = createLocalProject();

  project.state.files.set(destinationPath, Buffer.from("different market image"));
  await assert.rejects(project.run(), /image verification failed/);

  assert.equal(project.state.records[0].image_path, sourcePath);
  assert.deepEqual(project.state.files.get(sourcePath), image);
  assert.equal(
    project.state.operations.some((operation) =>
      /^(upload|update|remove):/.test(operation),
    ),
    false,
  );
});

test("market migration reports missing source and destination images on a retry", async () => {
  const project = createLocalProject();

  project.state.failCleanup = true;
  await assert.rejects(project.run(), /rerun to finish source cleanup/);
  project.state.files.clear();
  await assert.rejects(
    project.run(),
    /Both source and destination images are missing/,
  );
});

test("failed market path updates retain the original image and retry without duplicate uploads", async () => {
  const project = createLocalProject();

  project.state.failUpdate = true;
  await assert.rejects(project.run(), /image path update failed/);
  assert.equal(project.state.records[0].image_path, sourcePath);
  assert.equal(project.state.files.has(sourcePath), true);
  assert.equal(
    project.state.operations.some((operation) => operation.startsWith("remove:")),
    false,
  );
  project.state.failUpdate = false;
  await project.run();

  assert.equal(project.state.records[0].image_path, destinationPath);
  assert.equal(project.state.files.has(sourcePath), false);
  assert.equal(
    project.state.operations.filter((operation) =>
      operation.startsWith("upload:"),
    ).length,
    1,
  );
});

test("market dry runs leave storage, database paths, and the recovery journal unchanged", async () => {
  const project = createLocalProject();

  await project.run({ dryRun: true });

  assert.equal(project.state.records[0].image_path, sourcePath);
  assert.deepEqual(project.state.files.get(sourcePath), image);
  assert.equal(project.state.files.has(destinationPath), false);
  assert.equal(project.state.localFiles.size, 0);
  assert.deepEqual(project.state.operations, []);
});

test("market migration rejects hosted URLs before reading or changing project data", async () => {
  const project = createLocalProject();

  await assert.rejects(
    project.run({ localUrl: "https://example.supabase.co" }),
    /must point to localhost or a loopback address/,
  );

  assert.deepEqual(project.state.operations, []);
  assert.equal(project.state.localFiles.size, 0);
});
