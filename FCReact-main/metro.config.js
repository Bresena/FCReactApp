// metro.config.js
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// asset extensions (keep)
config.resolver.assetExts.push(
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp'
);

// alias support (@/)
config.resolver.alias = {
  '@': path.resolve(__dirname),
};

module.exports = config;
