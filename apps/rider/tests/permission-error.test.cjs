const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const source = readFileSync(
  path.resolve(__dirname, "../app/(auth)/permission-error.tsx"),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
});
const action = Symbol("AuthAction"),
  redirect = Symbol("Redirect"),
  loading = Symbol("Loading"),
  error = Symbol("AuthError");
const jsx = (type, props) => ({ type, props });
function render(auth, permission) {
  const modules = {
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "expo-router": { Redirect: redirect },
    "lucide-react-native": { ShieldAlert: "ShieldAlert" },
    "react-native": { ScrollView: "ScrollView", Text: "Text", View: "View" },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView" },
    "@palenque/design-tokens": { themeColors: { primary: "blue" } },
    "@/src/features/auth/components/AuthAction": { AuthAction: action },
    "@/src/features/auth/components/AuthError": { AuthError: error },
    "@/src/features/auth/components/AuthScreenLoading": {
      AuthScreenLoading: loading,
    },
    "@/src/features/auth/usePermissionError": {
      __esModule: true,
      default: () => permission,
    },
    "@/src/hooks/useAuth": { __esModule: true, default: () => auth },
  };
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    require: (id) => {
      if (!(id in modules)) throw new Error(id);
      return modules[id];
    },
  });
  return exports.default();
}
function find(node, type) {
  if (!node || typeof node !== "object") return [];
  if (Array.isArray(node)) return node.flatMap((child) => find(child, type));
  return [
    ...(node.type === type ? [node] : []),
    ...find(node.props?.children, type),
  ];
}

const base = {
  loading: false,
  session: {},
  profileError: null,
  enrolled: false,
  hasRiderRole: false,
  isAdmin: false,
};
const switchAccount = () => {};
const permission = {
  checkingAccess: false,
  error: "",
  loading: false,
  switchAccount,
};
test("blocked accounts can switch accounts instead of registering", () => {
  for (const overrides of [
    {},
    { enrolled: true },
    { isAdmin: true },
    { isAdmin: true, enrolled: true, hasRiderRole: true },
    { hasRiderRole: true },
  ]) {
    const tree = render({ ...base, ...overrides }, permission);
    const actions = find(tree, action);
    assert.equal(find(tree, redirect).length, 0);
    assert.equal(actions.length, 1);
    assert.equal(actions[0].props.label, "Log in with a different account");
    assert.equal(actions[0].props.onPress, switchAccount);
  }
});
test("eligible rider redirects to the app", () => {
  const tree = render(
    { ...base, enrolled: true, hasRiderRole: true },
    permission,
  );
  assert.equal(tree.type, redirect);
  assert.equal(tree.props.href, "/");
});
test("loading and missing session or profile error are handled first", () => {
  assert.equal(render({ ...base, loading: true }, permission).type, loading);
  assert.equal(
    render(base, { ...permission, checkingAccess: true }).type,
    loading,
  );
  assert.equal(render({ ...base, session: null }, permission).type, redirect);
  assert.equal(
    render({ ...base, profileError: "error" }, permission).type,
    redirect,
  );
});
test("switch-account progress and errors are surfaced", () => {
  const tree = render(base, {
    ...permission,
    loading: true,
    error: "Could not sign out",
  });
  assert.equal(find(tree, action)[0].props.loading, true);
  assert.equal(find(tree, error)[0].props.message, "Could not sign out");
});
