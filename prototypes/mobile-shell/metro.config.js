const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
const shared = path.resolve(__dirname, '../../packages/shared');

// The prototype is outside the npm workspaces, so the shared package is aliased to its source.
config.watchFolders = [shared];
config.resolver.resolveRequest = (context, name, platform) => {
  const module = name.match(/^(?:@grnyte\/shared\/|#)(map\/.+)$/)?.[1];
  return module
    ? { type: 'sourceFile', filePath: path.join(shared, 'src', `${module}.ts`) }
    : context.resolveRequest(context, name, platform);
};

module.exports = config;
