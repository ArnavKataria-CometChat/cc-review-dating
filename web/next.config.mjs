/** @type {import('next').NextConfig} */
const nextConfig = {
  // Emit a self-contained server bundle for a small production Docker image.
  output: "standalone",
  reactStrictMode: true,
  // The CometChat Calls SDK (@cometchat/calls-sdk-javascript) references Node
  // built-ins (fs/path) behind a runtime browser check that webpack still tries
  // to resolve during the client build. Stub them out on the client so the build
  // doesn't fail with "Can't resolve 'fs'". The SDKs are browser-only and loaded
  // via next/dynamic({ ssr: false }), so this never runs on the server.
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve = config.resolve || {};
      config.resolve.fallback = {
        ...(config.resolve.fallback || {}),
        fs: false,
        path: false,
      };
    }
    return config;
  },
};

export default nextConfig;
