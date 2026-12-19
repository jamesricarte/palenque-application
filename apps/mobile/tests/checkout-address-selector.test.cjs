const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const ts = require("typescript");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const filename = path.join(
  __dirname,
  "../src/features/app/checkout/components/CheckoutAddressSelector.tsx",
);
const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.React,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const mocks = {
  react: React,
  "react-native": {
    ActivityIndicator: "ActivityIndicator",
    Pressable: "Pressable",
    Text: "Text",
    View: "View",
  },
  "lucide-react-native": { MapPin: "MapPin", Phone: "Phone", Plus: "Plus" },
  "@/src/constants/theme": { themeColors: { primary: "orange", muted: "gray" } },
  "@/src/features/app/checkout/address": {
    formatAddress: (address) => address.street_address,
  },
  "@/src/features/app/checkout/useCheckoutAddressPicker": {
    useCheckoutAddressPicker: () => {
      const [expanded, setExpanded] = React.useState(false);
      return {
        expanded,
        toggle: () => setExpanded((current) => !current),
        select: () => setExpanded(false),
      };
    },
  },
};
const compiled = { exports: {} };

vm.runInNewContext(source, {
  module: compiled,
  exports: compiled.exports,
  React,
  require: (name) => mocks[name],
});

const renderSelector = (props) => {
  let root;
  renderer.act(() => {
    root = renderer.create(
      React.createElement(compiled.exports.CheckoutAddressSelector, {
        addresses: [],
        loading: false,
        initialLoading: false,
        error: "",
        ...props,
      }),
    );
  });
  return root;
};

test("initial loading hides saved and empty address actions", () => {
  const address = { id: 6, street_address: "Market Road" };
  const root = renderSelector({
    initialLoading: true,
    loading: true,
    addresses: [address],
    selectedAddress: address,
  });
  const output = JSON.stringify(root.toJSON());

  assert.match(output, /Loading delivery addresses/);
  assert.doesNotMatch(output, /Market Road|Add address|Change/);
  renderer.act(() => root.unmount());
});

test("empty results offer address entry and saved results offer change", () => {
  const empty = renderSelector({});
  assert.match(JSON.stringify(empty.toJSON()), /Add address/);
  renderer.act(() => empty.unmount());

  const address = { id: 6, street_address: "Market Road" };
  const saved = renderSelector({ addresses: [address], selectedAddress: address });
  const output = JSON.stringify(saved.toJSON());

  assert.match(output, /Market Road/);
  assert.match(output, /Change/);
  assert.doesNotMatch(output, /Add address/);
  renderer.act(() => saved.unmount());
});
