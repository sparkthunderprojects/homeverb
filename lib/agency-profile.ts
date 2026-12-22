export const DAYS = [
  { key: 'mon', label: 'Monday' }, { key: 'tue', label: 'Tuesday' }, { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' }, { key: 'fri', label: 'Friday' }, { key: 'sat', label: 'Saturday' }, { key: 'sun', label: 'Sunday' },
] as const;
export type DayKey = (typeof DAYS)[number]['key'];
export type Hours = Partial<Record<DayKey, { open: string; close: string } | null>>;

export const SERVICES = ['Sales', 'Lettings', 'Property management', 'Valuations', 'Land and new homes', 'Auctions', 'Commercial', 'Block management', 'Holiday lets', 'Relocation'];
export const MEMBERSHIPS = ['Propertymark', 'ARLA Propertymark', 'NAEA Propertymark', 'The Property Ombudsman', 'Property Redress Scheme', 'Client money protection', 'Deposit Protection Service', 'Rightmove and Zoopla partner'];

export function cleanHours(h: unknown): Hours {
  const out: Hours = {};
  if (!h || typeof h !== 'object') return out;
  for (const { key } of DAYS) {
    const v = (h as any)[key];
    out[key] = v && typeof v.open === 'string' && typeof v.close === 'string' ? { open: v.open, close: v.close } : null;
  }
  return out;
}
export const hasHours = (h: Hours) => DAYS.some(({ key }) => h[key]);

const toMin = (t: string) => { const [a, b] = t.split(':').map(Number); return a * 60 + (b || 0); };

/** Whether the office is open now, in UK time. */
export function openStatus(h: Hours, now = new Date()): { open: boolean; text: string } | null {
  if (!hasHours(h)) return null;
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now);
  const wd = (parts.find((p) => p.type === 'weekday')?.value || 'Mon').slice(0, 3).toLowerCase() as DayKey;
  const mins = Number(parts.find((p) => p.type === 'hour')?.value) % 24 * 60 + Number(parts.find((p) => p.type === 'minute')?.value);
  const today = h[wd];
  if (today && mins >= toMin(today.open) && mins < toMin(today.close)) return { open: true, text: `Open now, until ${today.close}` };
  if (today && mins < toMin(today.open)) return { open: false, text: `Closed, opens at ${today.open}` };
  const order = DAYS.map((d) => d.key);
  for (let i = 1; i <= 7; i++) {
    const k = order[(order.indexOf(wd) + i) % 7];
    const d = h[k];
    if (d) return { open: false, text: `Closed, opens ${i === 1 ? 'tomorrow' : DAYS.find((x) => x.key === k)!.label} at ${d.open}` };
  }
  return { open: false, text: 'Closed' };
}
