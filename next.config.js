/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  // The Cloudflare build container has no build cache to reuse, and webpack's cache
  // serialisation was what ran the build out of memory. Turn it off for production builds.
  webpack: (config, { dev, isServer, nextRuntime }) => {
    if (!dev) { config.cache = false; config.parallelism = 2; }
    // Server and edge bundles are minified again by next-on-pages (esbuild), so minifying them here too
    // only costs memory. The browser bundles are still minified.
    if (!dev && (isServer || nextRuntime === 'edge')) config.optimization.minimize = false;
    return config;
  },
};

module.exports = nextConfig;
