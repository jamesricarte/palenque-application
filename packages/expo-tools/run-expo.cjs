const { spawn } = require("node:child_process");
const { readFile, writeFile } = require("node:fs/promises");
const { createRequire } = require("node:module");
const { networkInterfaces } = require("node:os");
const { join } = require("node:path");

const projectRoot = process.cwd();
const resolveFromProject = createRequire(join(projectRoot, "package.json"));
const command = process.argv[2];
const extraArguments = process.argv.slice(3);
const deviceArguments = extraArguments.some((argument) =>
  /^(?:--device|-d)(?:=|$)/.test(argument),
)
  ? []
  : ["--device"];
const expoArguments = {
  start: ["start", "-c"],
  android: ["run:android", ...deviceArguments],
  ios: ["run:ios", ...deviceArguments],
  web: ["start", "--web"],
};

function getNetworkAddress() {
  const interfaces = Object.entries(networkInterfaces());
  const preferredNames = /^(en0|eth0|wlan0|wi-fi|ethernet)$/i;
  const candidates = interfaces.flatMap(([name, addresses]) =>
    (addresses ?? [])
      .filter(
        (address) =>
          address.family === "IPv4" &&
          !address.internal &&
          !address.address.startsWith("169.254."),
      )
      .map((address) => ({ name, address: address.address })),
  );
  const selected =
    candidates.find((candidate) => preferredNames.test(candidate.name)) ??
    candidates[0];

  if (!selected) {
    throw new Error("No usable network IPv4 address was found.");
  }

  return selected.address;
}

function getOptionValue(option) {
  const optionIndex = extraArguments.indexOf(option);
  const assignedOption = extraArguments.find((argument) =>
    argument.startsWith(`${option}=`),
  );

  return (
    assignedOption?.slice(option.length + 1) ??
    (optionIndex === -1 ? undefined : extraArguments[optionIndex + 1])
  );
}

async function updateSupabaseUrl() {
  const environmentPath = join(projectRoot, ".env.local");
  const contents = await readFile(environmentPath, "utf8");
  const urlLine = /^EXPO_PUBLIC_SUPABASE_URL=(.*)$/m;
  const match = contents.match(urlLine);

  if (!match) {
    throw new Error(
      `EXPO_PUBLIC_SUPABASE_URL is missing from ${environmentPath}.`,
    );
  }

  const configuredUrl = match[1].trim();
  const networkAddress = getNetworkAddress();
  const hostPattern = /^(https?:\/\/)(?:\[[^\]]+\]|[^/:?#]+)(?=[:/?#]|$)/i;

  if (!hostPattern.test(configuredUrl)) {
    throw new Error(
      "EXPO_PUBLIC_SUPABASE_URL must be an HTTP(S) URL with a host.",
    );
  }

  const replacedUrl = configuredUrl.replace(
    hostPattern,
    (matchedHost, protocol) => `${protocol}${networkAddress}`,
  );
  let supabaseUrl;

  try {
    supabaseUrl = new URL(replacedUrl);
  } catch {
    throw new Error("EXPO_PUBLIC_SUPABASE_URL has an invalid port or path.");
  }

  const updatedContents = contents.replace(
    urlLine,
    `EXPO_PUBLIC_SUPABASE_URL=${supabaseUrl.href}`,
  );

  if (updatedContents !== contents) {
    await writeFile(environmentPath, updatedContents);
    console.log(`Updated local Supabase URL to ${supabaseUrl.origin}`);
  }
}

async function main() {
  if (!Object.hasOwn(expoArguments, command)) {
    throw new Error(`Unknown Expo command: ${command}`);
  }

  const expoPath = resolveFromProject.resolve("expo/bin/cli");
  const isDevelopment =
    !extraArguments.some((argument) => argument === "--help" || argument === "-h") &&
    !["production", "test"].includes(process.env.NODE_ENV) &&
    !extraArguments.includes("--no-dev") &&
    !(
      command === "android" &&
      /release|prod/i.test(getOptionValue("--variant") ?? "")
    ) &&
    !(
      command === "ios" &&
      /release|prod/i.test(getOptionValue("--configuration") ?? "")
    );

  if (isDevelopment) {
    await updateSupabaseUrl();
  }

  const child = spawn(
    process.execPath,
    [expoPath, ...expoArguments[command], ...extraArguments],
    {
      cwd: projectRoot,
      stdio: "inherit",
      env: {
        ...process.env,
        ...(command === "android" && {
          ANDROID_HOME: process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT,
        }),
      },
    },
  );

  child.on("exit", (code, signal) => {
    process.exitCode = signal ? 1 : (code ?? 1);
  });
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
