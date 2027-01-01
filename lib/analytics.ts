/** Finds a Google Analytics (G-…) or Tag Manager (GTM-…) ID in whatever the admin pasted: the whole snippet, or just the ID. */
export function parseAnalyticsId(input: string): string | null {
  const m = input.match(/\b(GTM-[A-Z0-9]{4,10}|G-[A-Z0-9]{6,12})\b/);
  return m ? m[1] : null;
}
export const ANALYTICS_KEY = 'analytics_id';
export const CONSENT_KEY = 'hv_analytics_consent';
export const CONSENT_EVENT = 'hv-analytics-consent';
