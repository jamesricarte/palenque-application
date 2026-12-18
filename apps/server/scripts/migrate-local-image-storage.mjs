import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, extname, join } from "node:path";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { parse as parseEnv } from "dotenv";

export async function migrateLocalImageStorage({
  tableName,
  bucketName,
  imageFolder,
  entityName,
  entityLabel,
  commandName,
  journalFilename,
  invalidIdMessage,
}) {
  const projectRoot = join(import.meta.dirname, "../../..");
  const secretsPath = join(
    projectRoot,
    "supabase/.temp/start-secrets/supabase_edge_runtime_palenque/env/docker.env",
  );
  const journalPath = join(projectRoot, `supabase/.temp/${journalFilename}`);
  const { values } = parseArgs({
    options: {
      "dry-run": { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
  });

  if (values.help) {
    console.log(`Usage: pnpm ${commandName} -- [--dry-run]`);
    return;
  }

  const localSecrets = await readFile(secretsPath, "utf8")
    .then(parseEnv)
    .catch(() => ({}));
  const localUrl =
    process.env.LOCAL_SUPABASE_URL ??
    `http://127.0.0.1:${localSecrets.SUPABASE_INTERNAL_HOST_PORT ?? "54321"}`;
  const serviceRoleKey =
    process.env.LOCAL_SUPABASE_SERVICE_ROLE_KEY ??
    localSecrets.SUPABASE_SERVICE_ROLE_KEY;
  const parsedUrl = new URL(localUrl);

  if (!["localhost", "127.0.0.1", "[::1]"].includes(parsedUrl.hostname)) {
    throw new Error(
      "LOCAL_SUPABASE_URL must point to localhost or a loopback address.",
    );
  }
  if (!serviceRoleKey) {
    throw new Error(
      "Start local Supabase or set LOCAL_SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  const client = createClient(localUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const storage = client.storage.from(bucketName);
  const journal = await readFile(journalPath, "utf8")
    .then(JSON.parse)
    .catch((error) => {
      if (error.code !== "ENOENT") throw error;

      return { localUrl, entries: [] };
    });

  if (journal.localUrl !== localUrl || !Array.isArray(journal.entries)) {
    throw new Error(
      `The ${entityName} storage migration journal belongs to a different local project.`,
    );
  }

  const records = [];
  let offset = 0;

  while (true) {
    const { data, error } = await client
      .from(tableName)
      .select("id, name, image_path")
      .order("id")
      .range(offset, offset + 499);

    if (error)
      throw new Error(`Cannot read local ${tableName}: ${error.message}`);

    records.push(...data);

    if (data.length < 500) break;
    offset += 500;
  }

  for (const record of records) {
    if (!Number.isSafeInteger(record.id) || record.id <= 0) {
      throw new Error(invalidIdMessage);
    }
    if (!record.image_path) continue;

    const extension = extname(record.image_path).toLowerCase();

    if (!/^\.[a-z0-9]+$/.test(extension)) {
      throw new Error(
        `${entityLabel} ${record.id} has an unsupported image extension.`,
      );
    }

    const destination = `${imageFolder}/${record.id}/${record.id}${extension}`;
    const previous = journal.entries.find((entry) => entry.id === record.id);

    if (previous) {
      if (
        previous.destination !== destination ||
        ![previous.source, previous.destination].includes(record.image_path)
      ) {
        throw new Error(
          `${entityLabel} ${record.id} changed since the migration began.`,
        );
      }
    } else {
      journal.entries.push({
        id: record.id,
        source: record.image_path,
        destination,
        hash: null,
        complete: false,
      });
    }
  }

  for (const entry of journal.entries) {
    const record = records.find((record) => record.id === entry.id);

    if (
      !record ||
      ![entry.source, entry.destination].includes(record.image_path)
    ) {
      throw new Error(
        `${entityLabel} ${entry.id} no longer matches the saved migration plan.`,
      );
    }

    console.log(
      `${entityLabel} ${entry.id}: ${entry.source} -> ${entry.destination}`,
    );
  }

  if (values["dry-run"]) {
    console.log(
      `Dry run complete: ${journal.entries.length} ${entityName} images checked.`,
    );
    return;
  }

  await saveJournal();

  for (const entry of journal.entries) {
    const record = records.find((record) => record.id === entry.id);
    const source = await download(entry.source);
    let destination =
      entry.source === entry.destination
        ? source
        : await download(entry.destination);

    if (!source && !entry.hash) {
      throw new Error(
        `Source image is missing for ${entityName} ${entry.id}; no files were removed.`,
      );
    }
    if (source) {
      const sourceHash = hash(source.content);

      if (entry.hash && entry.hash !== sourceHash) {
        throw new Error(
          `Source image changed for ${entityName} ${entry.id}; no files were removed.`,
        );
      }

      entry.hash = sourceHash;
      await saveJournal();
    }
    if (!destination) {
      if (!source) {
        throw new Error(
          `Both source and destination images are missing for ${entityName} ${entry.id}.`,
        );
      }

      const { error } = await storage.upload(
        entry.destination,
        source.content,
        {
          contentType: source.contentType || "application/octet-stream",
          upsert: false,
        },
      );

      if (error)
        throw new Error(
          `${entityLabel} ${entry.id} upload failed: ${error.message}`,
        );

      destination = await download(entry.destination);
    }
    if (!destination || hash(destination.content) !== entry.hash) {
      throw new Error(
        `${entityLabel} ${entry.id} image verification failed; no files were removed.`,
      );
    }
    if (record.image_path !== entry.destination) {
      const { data, error } = await client
        .from(tableName)
        .update({ image_path: entry.destination })
        .eq("id", entry.id)
        .eq("image_path", entry.source)
        .select("id")
        .maybeSingle();

      if (error || !data) {
        throw new Error(
          `${entityLabel} ${entry.id} image path update failed; original image retained.`,
        );
      }

      record.image_path = entry.destination;
    }

    console.log(`Verified ${entityName} ${entry.id}: ${entry.destination}`);
  }

  for (const entry of journal.entries) {
    if (entry.source !== entry.destination) {
      const { count, error: referenceError } = await client
        .from(tableName)
        .select("id", { count: "exact", head: true })
        .eq("image_path", entry.source);

      if (referenceError || count !== 0) {
        throw new Error(
          `${entityLabel} ${entry.id} source is still referenced or could not be checked.`,
        );
      }

      const { error } = await storage.remove([entry.source]);

      if (error) {
        throw new Error(
          `${entityLabel} ${entry.id} migrated; rerun to finish source cleanup: ${error.message}`,
        );
      }
    }

    entry.complete = true;
    await saveJournal();
  }

  console.log(
    `Migrated and verified ${journal.entries.length} ${entityName} images.`,
  );

  async function download(objectPath) {
    const { data, error } = await storage.download(objectPath);

    if (error) {
      const responseDetails =
        typeof error.originalError?.clone === "function"
          ? await error.originalError
              .clone()
              .json()
              .catch(() => null)
          : null;
      const statusCode = Number(
        error.statusCode ?? responseDetails?.statusCode ?? error.status,
      );

      if (statusCode === 404) return null;

      throw new Error(`Cannot download ${objectPath}: ${error.message}`);
    }

    return {
      content: Buffer.from(await data.arrayBuffer()),
      contentType: data.type,
    };
  }

  function hash(content) {
    return createHash("sha256").update(content).digest("hex");
  }

  async function saveJournal() {
    await mkdir(dirname(journalPath), { recursive: true });
    await writeFile(
      `${journalPath}.tmp`,
      `${JSON.stringify(journal, null, 2)}\n`,
      {
        mode: 0o600,
      },
    );
    await rename(`${journalPath}.tmp`, journalPath);
  }
}
