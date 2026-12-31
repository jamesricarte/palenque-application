const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
const notificationsPackage = path.resolve(
  __dirname,
  "../../packages/native-notifications",
);

config.watchFolders = Array.from(
  new Set([...config.watchFolders, notificationsPackage]),
);
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  "@palenque/native-notifications": notificationsPackage,
};

module.exports = withNativeWind(config, { input: "./global.css" });
