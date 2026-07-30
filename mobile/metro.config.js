// Metro config (Expo default + one CometChat calls-SDK fix).
//
// @cometchat/calls-sdk-react-native@5's CJS entry (dist/index.js, its "main")
// begins with a stray ESM `import "./polyfills"` mixed into an otherwise
// require()-based file, which Metro can fail to resolve (→ the calls SDK imports
// as undefined at runtime). The package also ships a well-formed ESM build at
// dist/index.mjs (its "module" field) — route the import there so the bundle is
// clean. See cometchat-native-calls §2 (setup landmines).
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@cometchat/calls-sdk-react-native') {
    return {
      filePath: path.resolve(
        __dirname,
        'node_modules/@cometchat/calls-sdk-react-native/dist/index.mjs',
      ),
      type: 'sourceFile',
    };
  }
  return originalResolveRequest
    ? originalResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
