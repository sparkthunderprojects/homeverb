import type { MetadataRoute } from 'next';
export const runtime = 'edge';
const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://homeverb.pages.dev';
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard/', '/admin/', '/broker/', '/api/', '/shortlist/', '/report/', '/embed/'] }], sitemap: `${BASE}/sitemap.xml` };
}
