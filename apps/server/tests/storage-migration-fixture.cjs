const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

module.exports = ({
  scriptFilename,
  tableName,
  image,
  sourcePath,
  defaultRecords,
}) => {
  const scriptPath = path.resolve(__dirname, "../scripts", scriptFilename);
  const enginePath = path.resolve(
    __dirname,
    "../scripts/migrate-local-image-storage.mjs",
  );
  const script = [enginePath, scriptPath]
    .map((filename) =>
      readFileSync(filename, "utf8")
        .replace(/^import .*;\n/gm, "")
        .replace("export async function", "async function")
        .replaceAll(
          "import.meta.dirname",
          JSON.stringify(path.dirname(scriptPath)),
        ),
    )
    .join("\n");

  const createLocalProject = (records = structuredClone(defaultRecords)) => {
    const state = {
      records,
      files: new Map([[sourcePath, image]]),
      localFiles: new Map(),
      operations: [],
      failCleanup: false,
      failUpdate: false,
    };
    const storage = {
      async download(objectPath) {
        if (!state.files.has(objectPath)) {
          return {
            data: null,
            error: {
              message: "{}",
              originalError: new Response(JSON.stringify({ statusCode: "404" }), {
                status: 400,
              }),
            },
          };
        }

        state.operations.push(`download:${objectPath}`);

        return {
          data: new Blob([state.files.get(objectPath)], { type: "image/png" }),
          error: null,
        };
      },
      async upload(objectPath, content) {
        state.operations.push(`upload:${objectPath}`);
        state.files.set(objectPath, Buffer.from(content));

        return { error: null };
      },
      async remove(objectPaths) {
        state.operations.push(`remove:${objectPaths.join(",")}`);

        if (state.failCleanup) return { error: { message: "Storage unavailable" } };

        objectPaths.forEach((objectPath) => state.files.delete(objectPath));

        return { error: null };
      },
    };
    const client = {
      storage: {
        from(bucketName) {
          assert.equal(bucketName, tableName);
          return storage;
        },
      },
      from(requestedTable) {
        assert.equal(requestedTable, tableName);

        const filters = [];
        let values;
        let head = false;
        let singular = false;
        const query = {
          select(columns, options) {
            head = options?.head ?? false;
            return query;
          },
          order() {
            return query;
          },
          range() {
            return query;
          },
          eq(column, value) {
            filters.push((row) => row[column] === value);
            return query;
          },
          update(fields) {
            values = fields;
            return query;
          },
          maybeSingle() {
            singular = true;
            return query;
          },
          then(resolve, reject) {
            const rows = state.records.filter((row) =>
              filters.every((filter) => filter(row)),
            );

            if (values && state.failUpdate) {
              return Promise.resolve({
                data: null,
                error: { message: "DB unavailable" },
              }).then(resolve, reject);
            }
            if (values) {
              rows.forEach((row) => {
                state.operations.push(`update:${row.id}`);
                Object.assign(row, values);
              });
            }

            return Promise.resolve({
              data: head ? null : singular ? rows[0] ?? null : structuredClone(rows),
              count: rows.length,
              error: null,
            }).then(resolve, reject);
          },
        };

        return query;
      },
    };
    const run = async ({ dryRun = false, localUrl } = {}) => {
      const bindings = {
        createHash,
        async mkdir() {},
        async readFile(filename) {
          if (filename.endsWith("docker.env")) return "local secrets";
          if (state.localFiles.has(filename)) return state.localFiles.get(filename);

          const error = new Error("Missing local file");

          error.code = "ENOENT";
          throw error;
        },
        async rename(source, destination) {
          state.localFiles.set(destination, state.localFiles.get(source));
          state.localFiles.delete(source);
        },
        async writeFile(filename, content) {
          state.localFiles.set(filename, content);
        },
        dirname: path.dirname,
        extname: path.extname,
        join: path.join,
        parseArgs: () => ({ values: { "dry-run": dryRun, help: false } }),
        createClient: () => client,
        parseEnv: () => ({ SUPABASE_SERVICE_ROLE_KEY: "test-local-key" }),
        process: { env: localUrl ? { LOCAL_SUPABASE_URL: localUrl } : {} },
        console: { log() {} },
        Buffer,
        URL,
      };

      return new AsyncFunction(...Object.keys(bindings), script)(
        ...Object.values(bindings),
      );
    };

    return { state, run };
  };

  return { createLocalProject };
};
