const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const config = getDefaultConfig(__dirname);

// Exclude on-device storybook from Metro bundling (v8/v10 conflict)
config.resolver.blockList = [
  /ondevice\/.*/,
  /\.ondevice\/.*/,
];

module.exports = withUniwindConfig(config, {
  cssEntryFile: './global.css',
  debug: true,
});
