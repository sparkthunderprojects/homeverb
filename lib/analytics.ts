/** Finds a Google Analytics (G-…) or Tag Manager (GTM-…) ID in whatever the admin pasted: the whole snippet, or just the ID. */
export function parseAnalyticsId(input: string): string | null {
  const m = input.match(/\b(GTM-[A-Z0-9]{4,10}|G-[A-Z0-9]{6,12})\b/);
  return m ? m[1] : null;
}
export const ANALYTICS_KEY = 'analytics_id';
/** Set to '1' on a visitor's device when they opt out of analytics on the Cookies page. */
export const OPTOUT_KEY = 'hv_analytics_optout';
