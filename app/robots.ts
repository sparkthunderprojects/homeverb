import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
export const runtime = 'edge';
const BASE = SITE_URL;
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard/', '/admin/', '/broker/', '/api/', '/shortlist/', '/report/', '/embed/'] }], sitemap: [`${BASE}/sitemap.xml`, `${BASE}/sitemap-schools.xml`] };
}
