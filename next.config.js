/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  // The Cloudflare build container has no build cache to reuse, and webpack's cache
  // serialisation was what ran the build out of memory. Turn it off for production builds.
  webpack: (config, { dev }) => {
    if (!dev) { config.cache = false; config.parallelism = 2; }
    return config;
  },
};

// The agent and broker help centre lives only in the 360 section. Old /help addresses go there.
nextConfig.redirects = async () => [
  { source: '/help', destination: '/360/help', permanent: true },
  { source: '/help/:slug', destination: '/360/help/:slug', permanent: true },
];

module.exports = nextConfig;
