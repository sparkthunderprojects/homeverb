import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
export const runtime = 'edge';
const BASE = SITE_URL;
// Search results and postcode pages are a different page for every postcode or filter, so a crawler can ask for millions of them and none can be stored.
// Each one costs database reads, so crawlers are told to leave them. Real pages (listings, agencies, areas, sold prices, guides) are in the sitemap.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard/', '/admin/', '/broker/', '/api/', '/shortlist/', '/report/', '/embed/', '/postcode/', '/properties?', '/estate-agents?', '/commercial/properties?', '/student?', '/sold-prices?', '/*?q='] }], sitemap: [`${BASE}/sitemap.xml`, `${BASE}/sitemap-schools.xml`] };
}
