// Matches a listing to its own address in the HM Land Registry sales for the same postcode.
// Precision over recall: if the address is not clearly one property, no history is shown.
import type { Sale } from '@/lib/sold-store';

const norm = (s: string | null | undefined) => (s || '').toUpperCase().replace(/&/g, ' AND ').replace(/[^A-Z0-9]+/g, ' ').trim();
const ABBREV: Record<string, string> = { RD: 'ROAD', ST: 'STREET', AVE: 'AVENUE', AV: 'AVENUE', LN: 'LANE', DR: 'DRIVE', CL: 'CLOSE', CT: 'COURT', PL: 'PLACE', GDNS: 'GARDENS', TER: 'TERRACE', CRES: 'CRESCENT', SQ: 'SQUARE', PK: 'PARK', GRN: 'GREEN', WY: 'WAY', HSE: 'HOUSE' };
/** Expand a closing abbreviation only (ST JOHNS RD -> ST JOHNS ROAD, not STREET JOHNS ROAD). */
const street = (s: string) => { const t = norm(s).split(' ').filter(Boolean); if (t.length) t[t.length - 1] = ABBREV[t[t.length - 1]] || t[t.length - 1]; return t.join(' '); };
const contains = (hay: string, needle: string) => !!needle && ` ${hay} `.includes(` ${needle} `);
const UNIT = /\b(FLAT|APARTMENT|APT|UNIT|ROOM|STUDIO|MAISONETTE|PENTHOUSE)\b/;

export type AddressInput = { address_line_1: string | null; address_line_2?: string | null };

export function matchSales(sales: Sale[], a: AddressInput): Sale[] | null {
  const text = norm(`${a.address_line_1 || ''} ${a.address_line_2 || ''}`);
  const first = norm(a.address_line_1);
  if (!text || !first) return null;
  // listing text with its own street normalised the same way
  const textStreet = street(text);
  const groups = new Map<string, Sale[]>();
  for (const s of sales) (groups.get(`${s.saon}|${s.paon}|${s.street}`) || groups.set(`${s.saon}|${s.paon}|${s.street}`, []).get(`${s.saon}|${s.paon}|${s.street}`)!).push(s);

  const hits: { g: Sale[]; exactUnit: boolean }[] = [];
  for (const g of Array.from(groups.values())) {
    const { saon, paon, street: st } = g[0];
    const p = norm(paon), sa = norm(saon), sr = street(st);
    if (!p) continue;
    // the number or house name must open the first line, or follow a flat / unit part
    const nameLike = !/^\d/.test(p);
    // "4 Jubilee Court" for Land Registry's "FLAT 4, JUBILEE COURT": the number is the flat
    const num = first.match(/^(\d+[A-Z]?) (.+)$/);
    const flatByNumber = !!(num && sa && nameLike && p === num[2] && sa.replace(/^(FLAT|APARTMENT|APT|UNIT|ROOM)\s+/, '') === num[1]);
    if (!flatByNumber && !(first.startsWith(`${p} `) || first === p || contains(first, p))) continue;
    // a building or house name is distinctive enough within one postcode that the street may be missing from the listing
    if (sr && !nameLike && !(contains(text, sr) || contains(textStreet, sr))) continue;
    const listingUnit = UNIT.test(text);
    if (!flatByNumber) {
      if (sa) { if (!contains(text, sa) && !contains(text, sa.replace(/^(FLAT|APARTMENT|APT|UNIT|ROOM)\s+/, ''))) continue; }
      else if (listingUnit) continue;
    }
    hits.push({ g, exactUnit: !!sa });
  }
  if (hits.length === 1) return hits[0].g;
  const exact = hits.filter((h) => h.exactUnit);
  return exact.length === 1 ? exact[0].g : null;
}
