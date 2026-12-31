import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseEnv } from "node:util";

const projectRoot = join(import.meta.dirname, "../../..");
const envPath = join(projectRoot, "supabase/functions/.env");
const workerUrl =
  "http://supabase_kong_palenque:8000/functions/v1/mobile-push-worker";

async function readPushSecrets() {
  const contents = await readFile(envPath, "utf8").catch(() => {
    throw new Error(
      "Set PUSH_WORKER_SECRET and EXPO_ACCESS_TOKEN in supabase/functions/.env.",
    );
  });
  return parseEnv(contents);
}

function dockerEndpoint() {
  if (process.env.DOCKER_HOST && !process.env.DOCKER_HOST.startsWith("unix://")) {
    throw new Error("Local push Vault setup requires a Docker Unix socket.");
  }

  let endpoint = process.env.DOCKER_CONTEXT
    ? undefined
    : process.env.DOCKER_HOST;

  if (!endpoint) {
    try {
      endpoint = execFileSync(
        "docker",
        ["context", "inspect", "--format", "{{.Endpoints.docker.Host}}"],
        { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
      ).trim();
    } catch {
      throw new Error(
        "Could not inspect the Docker context for local push Vault setup.",
      );
    }
  }

  if (!endpoint.startsWith("unix://")) {
    throw new Error("Local push Vault setup requires a Docker Unix socket.");
  }

  return endpoint;
}

function escapeCopyValue(value) {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("\t", "\\t")
    .replaceAll("\r", "\\r")
    .replaceAll("\n", "\\n");
}

function vaultBootstrapSql(workerSecret) {
  return [
    "BEGIN;",
    "CREATE TEMP TABLE local_push_vault_entries (name text, value text) ON COMMIT DROP;",
    "COPY local_push_vault_entries (name, value) FROM STDIN;",
    `mobile_push_worker_url\t${escapeCopyValue(workerUrl)}`,
    `mobile_push_worker_secret\t${escapeCopyValue(workerSecret)}`,
    "\\.",
    `DO $bootstrap$
DECLARE
  entry record;
  existing_id uuid;
  existing_value text;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('palenque.local_push_vault_bootstrap', 0));
  FOR entry IN SELECT name, value FROM pg_temp.local_push_vault_entries LOOP
    SELECT id, decrypted_secret INTO existing_id, existing_value
      FROM vault.decrypted_secrets WHERE name = entry.name;

    IF existing_id IS NULL THEN
      PERFORM vault.create_secret(entry.value, entry.name);
    ELSIF existing_value IS DISTINCT FROM entry.value THEN
      PERFORM vault.update_secret(existing_id, entry.value);
    END IF;
  END LOOP;
END
$bootstrap$;`,
    "COMMIT;",
    "",
  ].join("\n");
}

async function main() {
  const secrets = await readPushSecrets();
  const missing = ["PUSH_WORKER_SECRET", "EXPO_ACCESS_TOKEN"].filter(
    (name) => !secrets[name]?.trim(),
  );

  if (missing.length) {
    throw new Error(`Set ${missing.join(" and ")} in supabase/functions/.env.`);
  }

  const endpoint = dockerEndpoint();
  const dockerEnv = { ...process.env };
  delete dockerEnv.DOCKER_CONTEXT;
  delete dockerEnv.DOCKER_HOST;

  try {
    execFileSync(
      "docker",
      [
        "--host", endpoint,
        "exec", "-i", "supabase_db_palenque",
        "psql", "-X", "--quiet", "--no-password", "--set", "ON_ERROR_STOP=1",
        "--host", "/var/run/postgresql", "--username", "postgres", "--dbname", "postgres",
      ],
      {
        env: dockerEnv,
        input: vaultBootstrapSql(secrets.PUSH_WORKER_SECRET),
        stdio: ["pipe", "ignore", "ignore"],
      },
    );
  } catch {
    throw new Error(
      "Could not configure local push Vault entries. Check the Palenque database container and Vault extension.",
    );
  }

  console.log("Local Supabase push Vault entries are ready.");
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
