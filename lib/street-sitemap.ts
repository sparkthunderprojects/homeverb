// Street pages (/street/<district>/<street>) go into the sitemap in daily batches, in the order set by scripts/build-street-queue.mjs
// (public/streets/queue.json). The sitemap works out how many are due from the date, so each day's batch appears by itself.
import { SITE_URL } from '@/lib/site';

export const STREET_START = Date.UTC(2026, 11, 31); // first batch: 31 Dec 2026
// Streets added per day: a steady 500 a day, so Google is never given too much to crawl at once.
// To change the pace, edit PER_DAY and redeploy.
const PER_DAY = 500;
export function streetsDueCount(now: Date): number {
  const day = Math.floor((now.getTime() - STREET_START) / 86400_000);
  return day < 0 ? 0 : (day + 1) * PER_DAY;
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
