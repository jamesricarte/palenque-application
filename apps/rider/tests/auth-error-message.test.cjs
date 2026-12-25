const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const typescript = require("typescript");

const source = readFileSync(
  path.resolve(__dirname, "../src/utils/getErrorMessage.ts"),
  "utf8",
);
const { outputText } = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
});
const exportsObject = {};
vm.runInNewContext(outputText, { exports: exportsObject });
const { getErrorMessage } = exportsObject;

test("prefers the server's authentication error over a generic request error", () => {
  const error = Object.assign(new Error("Request failed"), {
    response: { data: { error: "Mobile number not found" } },
  });
  assert.equal(getErrorMessage(error, "fallback"), "Mobile number not found");
});

test("handles nested, message and plain response payloads", () => {
  assert.equal(
    getErrorMessage({
      response: { data: { error: { message: "Nested error" } } },
    }),
    "Nested error",
  );
  assert.equal(
    getErrorMessage({ response: { data: { message: "Response message" } } }),
    "Response message",
  );
  assert.equal(
    getErrorMessage({ response: { data: "Plain response" } }),
    "Plain response",
  );
});

test("uses thrown messages and a fallback for empty or unknown errors", () => {
  assert.equal(getErrorMessage(new Error("Invalid code")), "Invalid code");
  assert.equal(getErrorMessage("Network error"), "Network error");
  assert.equal(getErrorMessage({ message: "   " }, "Try again"), "Try again");
  assert.equal(getErrorMessage(null, "Try again"), "Try again");
});

const otpSource = readFileSync(
  path.resolve(__dirname, "../src/features/auth/phoneOtp.ts"),
  "utf8",
);
const otpOutput = typescript.transpileModule(otpSource, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
}).outputText;
function otpWithError(error) {
  const exports = {};
  vm.runInNewContext(otpOutput, {
    exports,
    require: () => ({
      supabase: { auth: { signInWithOtp: async () => ({ error }) } },
    }),
  });
  return exports.requestPhoneOtp;
}

test("unknown login directs the user to register", async () => {
  for (const code of ["otp_disabled", "user_not_found"]) {
    await assert.rejects(
      otpWithError({ code })("+123", "login"),
      /No account was found for this number/,
    );
  }
});
test("other login and registration failures remain unchanged", async () => {
  const other = { code: "rate_limit", message: "Slow down" };
  await assert.rejects(
    otpWithError(other)("+123", "login"),
    (actual) => actual === other,
  );
  const registration = { code: "otp_disabled", message: "Registration failed" };
  await assert.rejects(
    otpWithError(registration)("+123", "register"),
    (actual) => actual === registration,
  );
});
