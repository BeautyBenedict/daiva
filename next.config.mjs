const nextConfig = {
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // The Solana libraries mention Node-only modules the browser never uses.
      config.resolve.fallback = { ...config.resolve.fallback, fs: false, path: false, os: false };
    }
    return config;
  },
};

export default nextConfig;
