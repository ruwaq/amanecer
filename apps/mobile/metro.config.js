// Expo SDK 55 auto-configures Metro for monorepos.
// Only custom config: support .db files as assets (Drizzle migrations).
const { getDefaultConfig } = require("expo/metro-config");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push("db", "wasm");

module.exports = config;
