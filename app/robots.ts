import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
export const runtime = 'edge';
const BASE = SITE_URL;
// Search results and postcode pages are a different page for every postcode or filter, so a crawler can ask for millions of them and none can be stored.
// Each one costs database reads, so crawlers are told to leave them. Real pages (listings, agencies, areas, sold prices, guides) are in the sitemap.
export default function robots(): MetadataRoute.Robots {
  const common = ['/dashboard/', '/admin/', '/broker/', '/api/', '/shortlist/', '/report/', '/embed/'];
  // AI crawlers were fetching about 900,000 sold-price postcode pages a day. They may read the rest of the site, but not these.
  const ai = { userAgent: ['ClaudeBot', 'GPTBot', 'CCBot', 'Amazonbot', 'Bytespider', 'PerplexityBot', 'meta-externalagent', 'Applebot-Extended', 'DataForSeoBot', 'AhrefsBot', 'SemrushBot', 'MJ12bot', 'PetalBot'], allow: '/', disallow: [...common, '/postcode/', '/sold-prices/postcode/', '/sold-prices/home/', '/street/', '/sold-prices?', '/properties?', '/estate-agents?'], crawlDelay: 10 };
  return { rules: [ai, { userAgent: '*', allow: '/', disallow: ['/dashboard/', '/admin/', '/broker/', '/api/', '/shortlist/', '/report/', '/embed/', '/postcode/', '/properties?', '/estate-agents?', '/commercial/properties?', '/student?', '/sold-prices?', '/*?q='] }], sitemap: [`${BASE}/sitemap.xml`, `${BASE}/sitemap-schools.xml`] };
}
