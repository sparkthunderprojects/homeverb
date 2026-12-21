import { getSectorRaw, summarise, toSales, type Sale } from '@/lib/sold-store';
import { sectorOf } from '@/lib/sold-utils';
import { stampDuty, monthlyPayment } from '@/lib/property-utils';

export const normPostcode = (pc: string) => pc.replace(/\s+/g, '').toUpperCase().replace(/^(.+)(.{3})$/, '$1 $2');

export function typeLetter(t: string | null | undefined): string | null {
  const s = (t || '').toLowerCase();
  if (s.includes('semi')) return 'S';
  if (s.includes('detached')) return 'D';
  if (s.includes('terrac') || s.includes('town') || s.includes('mews')) return 'T';
  if (s.includes('flat') || s.includes('apartment') || s.includes('maisonette') || s.includes('studio')) return 'F';
  return null;
}

export type Insights = {
  sector: string;
  basis: 'type' | 'all';
  count: number;
  median: number | null;
  fromYear: number;
  toYear: number;
  diffPct: number | null;
  history: Sale[];
  recent: Sale[];
};

type P = { postcode: string | null; price: number | null; listing_type: string; property_type: string | null; address_line_1: string | null };

/** Compares a listing with recent Land Registry sales in its postcode sector, and finds this address's own sales. */
export async function loadInsights(p: P): Promise<Insights | null> {
  const sector = sectorOf(p.postcode);
  if (!sector || !p.postcode) return null;
  const [out, d] = sector.split(' ');
  const raw = await getSectorRaw(out, d);
  if (!raw || raw.length === 0) return null;
  const sales = toSales(raw);
  const toYear = Number(sales[0].date.slice(0, 4));
  const fromYear = toYear - 2;
  const win = sales.filter((s) => Number(s.date.slice(0, 4)) >= fromYear);
  const letter = typeLetter(p.property_type);
  let pool = letter ? win.filter((s) => s.type === letter) : [];
  let basis: 'type' | 'all' = 'type';
  if (pool.length < 5) { pool = win; basis = 'all'; }
  if (pool.length < 5) { pool = sales; basis = 'all'; }
  const s = summarise(pool);

  const pc = normPostcode(p.postcode);
  const first = (p.address_line_1 || '').split(',')[0].trim().toUpperCase();
  const num = (p.address_line_1 || '').match(/^(\d+[A-Za-z]?)\b/)?.[1]?.toUpperCase();
  const history = sales.filter((x) => x.pc === pc && !x.saon && (x.paon.toUpperCase() === num || x.paon.toUpperCase() === first));
  const recent = sales.filter((x) => x.pc === pc).slice(0, 8);

  const diffPct = p.listing_type === 'sale' && p.price && s.median ? ((p.price - s.median) / s.median) * 100 : null;
  return { sector, basis, count: s.count, median: s.median, fromYear, toYear, diffPct, history, recent };
}

export function buyCosts(price: number, o: { depositPct: number; firstTime: boolean; additional: boolean; rate: number; years: number; legal: number; survey: number; moving: number }) {
  const deposit = Math.round(price * (o.depositPct / 100));
  const sdlt = stampDuty(price, { firstTime: o.firstTime, additional: o.additional });
  const upfront = deposit + sdlt + o.legal + o.survey + o.moving;
  const monthly = Math.round(monthlyPayment(price - deposit, o.rate, o.years));
  return { deposit, sdlt, upfront, monthly };
}
