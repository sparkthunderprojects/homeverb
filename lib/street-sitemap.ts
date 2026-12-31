// Street pages (/street/<district>/<street>) go into the sitemap in daily batches, in the order set by scripts/build-street-queue.mjs
// (public/streets/queue.json). The sitemap works out how many are due from the date, so each day's batch appears by itself.
import { SITE_URL } from '@/lib/site';

export const STREET_START = Date.UTC(2026, 11, 31); // first batch: 31 Dec 2026
// Streets added per day: 500 a day for the first 3 days, 2,000 a day for the next 7, then 5,000 a day.
// If database reads or Cloudflare requests rise, lower these numbers and redeploy.
export function streetsDueCount(now: Date): number {
  const day = Math.floor((now.getTime() - STREET_START) / 86400_000);
  if (day < 0) return 0;
  const first = Math.min(day + 1, 3) * 500;
  const next = Math.max(0, Math.min(day + 1, 10) - 3) * 2000;
  const rest = Math.max(0, day + 1 - 10) * 5000;
  return first + next + rest;
}

export async function streetsDue(now: Date): Promise<string[]> {
  const n = streetsDueCount(now);
  if (n === 0) return [];
  try {
    const r = await fetch(`${SITE_URL}/streets/queue.json`, { next: { revalidate: 3600 } } as RequestInit);
    if (!r.ok) return [];
    const q = (await r.json()) as string[];
    return q.slice(0, n);
  } catch { return []; }
}
