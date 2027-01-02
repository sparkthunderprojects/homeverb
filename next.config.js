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

// Standard browser protections on every page. The embeddable house-price widget (/embed/...) is meant to be framed by other sites, so it is left out of the frame rule.
// Location stays allowed for our own pages (the route finder asks for it); camera, microphone and payment requests are switched off.
const common = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
];
nextConfig.headers = async () => [
  { source: '/:path*', headers: common },
  { source: '/:path((?!embed/).*)', headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
];

module.exports = nextConfig;
