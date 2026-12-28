// Address-level helpers for sold prices: stable page addresses for each home, and the search suggestions behind the search box.
// Everything reads the same R2 files as the postcode and street pages (no database calls).
import { getOutcode, getSectorRaw, getTown, getTownsIndex, pcSlug, toSales, type Sale } from '@/lib/sold-store';
import { soldAddress, titleCase } from '@/lib/sold-utils';

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

type AddrParts = { saon?: string | null; paon?: string | null; street?: string | null };
/** "FLAT 4", "TRINITY COURT", "ST MICHAELS ROAD" -> "flat-4-trinity-court-st-michaels-road" */
export const addrSlug = (a: AddrParts) => slugify([a.saon, a.paon, a.street].filter(Boolean).join(' ')) || 'property';
export const addrKey = (a: AddrParts & { pc: string }) => `${a.pc}|${a.saon || ''}|${a.paon || ''}|${a.street || ''}`;
export const addressHref = (s: Sale) => `/sold-prices/home/${pcSlug(s.pc)}/${addrSlug(s)}`;
export const streetHref = (outcode: string, street: string) => `/sold-prices/street/${outcode}/${slugify(street)}`;

/** Every sale at one address, newest first, or null when the address is not in the data. */
export async function loadAddress(pc: string, slug: string) {
  const [out, inn] = pc.split(' ');
  const raw = await getSectorRaw(out, inn[0]);
  if (!raw) return null;
  const sector = toSales(raw);
  const inPc = sector.filter((s) => s.pc === pc);
  const mine = inPc.filter((s) => addrSlug(s) === slug).sort((a, b) => (a.date < b.date ? 1 : -1));
  if (mine.length === 0) return null;
  return { out, sector, mine };
}

/** Sales on one street across every postcode sector it runs through. */
export async function loadStreetSales(outcode: string, street: string): Promise<Sale[]> {
  const meta = await getOutcode(outcode);
  const digits = meta && meta.streets[street] ? Array.from(new Set(String(meta.streets[street]).split(''))) : [];
  const files = await Promise.all(digits.map((d) => getSectorRaw(outcode, d)));
  return files.flatMap((f) => (f ? toSales(f) : [])).filter((s) => s.street === street);
}

/* ---------------------------------------------------------------- search suggestions */

export type Suggestion = { kind: 'address' | 'street' | 'postcode' | 'town'; label: string; sub?: string; href: string };
export type SuggestResult = { suggestions: Suggestion[]; hint?: string };

const OUT = '[A-Z]{1,2}[0-9][A-Z0-9]?';
const FULL_PC = new RegExp(`\\b(${OUT}) ?([0-9][A-Z]{2})\\b`);
const OUT_ONLY = new RegExp(`^${OUT}$`);

function groupAddresses(sales: Sale[]) {
  const seen = new Map<string, Sale>();
  for (const s of sales) {
    const k = addrKey(s);
    const cur = seen.get(k);
    if (!cur || s.date > cur.date) seen.set(k, s);
  }
  return Array.from(seen.values());
}
const addrSuggestion = (s: Sale): Suggestion => ({ kind: 'address', label: soldAddress({ ...s, locality: '', town: '' }), sub: `${s.town ? titleCase(s.town) + ', ' : ''}${s.pc}`, href: addressHref(s) });

export async function suggest(q: string): Promise<SuggestResult> {
  const up = q.toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (up.length < 3) return { suggestions: [] };

  /* A full postcode, with or without the start of an address: list its addresses. */
  const m = up.match(FULL_PC);
  if (m) {
    const pc = `${m[1]} ${m[2]}`;
    const rest = up.replace(m[0], ' ').replace(/\s+/g, ' ').trim();
    const raw = await getSectorRaw(m[1], m[2][0]);
    const here = raw ? groupAddresses(toSales(raw).filter((s) => s.pc === pc)) : [];
    if (here.length === 0) return { suggestions: [], hint: `No sales are recorded for ${pc}.` };
    const label = (s: Sale) => [s.saon, s.paon, s.street].filter(Boolean).join(' ');
    const alt = (s: Sale) => [s.paon, s.street].filter(Boolean).join(' ');
    const hits = (rest ? here.filter((s) => label(s).startsWith(rest) || alt(s).startsWith(rest)) : here)
      .sort((a, b) => label(a).localeCompare(label(b), 'en', { numeric: true })).slice(0, 8);
    const out: Suggestion[] = hits.map(addrSuggestion);
    out.push({ kind: 'postcode', label: `All ${here.length} addresses in ${pc}`, href: `/sold-prices/postcode/${pcSlug(pc)}` });
    return { suggestions: out };
  }

  const tokens = up.split(' ');
  const idx = (await getTownsIndex()) || [];

  /* Work out where to look: an outcode typed last (RG14) or a town name typed last (Newbury). */
  let scope: string[] = [];
  let restTokens = tokens;
  let townLabel = '';
  const lastTok = tokens[tokens.length - 1];
  if (tokens.length > 1 && OUT_ONLY.test(lastTok)) {
    scope = [lastTok];
    restTokens = tokens.slice(0, -1);
  } else {
    for (let k = Math.min(3, tokens.length - 1); k >= 1; k--) {
      const cand = tokens.slice(-k).join(' ');
      const town = idx.find((t) => t[0] === cand);
      if (town) {
        const file = await getTown(town[1]);
        scope = (file?.outcodes || []).sort((a, b) => b[1] - a[1]).slice(0, 6).map((o) => o[0]);
        restTokens = tokens.slice(0, -k);
        townLabel = titleCase(town[0]);
        break;
      }
    }
  }

  if (scope.length === 0) {
    /* No place named yet: offer towns that start with what was typed, and say what is needed. */
    const towns = /[0-9]/.test(up) ? [] : idx.filter((t) => t[0].startsWith(up)).sort((a, b) => b[2] - a[2]).slice(0, 5);
    return {
      suggestions: towns.map((t) => ({ kind: 'town' as const, label: titleCase(t[0]), sub: 'Town or city', href: `/sold-prices?q=${encodeURIComponent(t[0])}` })),
      hint: 'Add a town or postcode, for example 80 Russell Road Newbury or 80 Russell Road RG14.',
    };
  }

  /* Number then street, for example "80 RUSSELL ROAD". */
  let number = '';
  if (restTokens.length > 1 && /^[0-9]+[A-Z]?$/.test(restTokens[0])) { number = restTokens[0]; restTokens = restTokens.slice(1); }
  const streetStr = restTokens.join(' ').trim();
  if (streetStr.length < 2) return { suggestions: [], hint: 'Keep typing the street name.' };

  const metas = await Promise.all(scope.map(async (o) => ({ o, meta: await getOutcode(o) })));
  const streets: { o: string; name: string; digits: string }[] = [];
  for (const { o, meta } of metas) {
    if (!meta) continue;
    for (const [name, digits] of Object.entries(meta.streets)) {
      if (name.startsWith(streetStr) || name.includes(` ${streetStr}`)) streets.push({ o, name, digits: String(digits) });
    }
  }
  streets.sort((a, b) => Number(b.name.startsWith(streetStr)) - Number(a.name.startsWith(streetStr)) || a.name.length - b.name.length);
  const top = streets.slice(0, 6);
  if (top.length === 0) return { suggestions: [], hint: `No street starting "${titleCase(streetStr)}" found${townLabel ? ` in ${townLabel}` : ''}.` };

  const out: Suggestion[] = [];
  if (number) {
    const files = await Promise.all(top.slice(0, 3).map(async (s) => {
      const f = await Promise.all(Array.from(new Set(s.digits.split(''))).map((d) => getSectorRaw(s.o, d)));
      return f.flatMap((x) => (x ? toSales(x) : [])).filter((x) => x.street === s.name);
    }));
    const homes = groupAddresses(files.flat()).filter((s) => s.paon === number || new RegExp(`^${number}[A-Z]?$`).test(s.paon) || s.saon === number);
    homes.sort((a, b) => a.street.localeCompare(b.street) || (a.saon + a.paon).localeCompare(b.saon + b.paon, 'en', { numeric: true }));
    out.push(...homes.slice(0, 8).map(addrSuggestion));
  }
  for (const s of top.slice(0, number ? 2 : 6)) out.push({ kind: 'street', label: titleCase(s.name), sub: `Sold prices on the street, ${s.o}`, href: streetHref(s.o, s.name) });
  return { suggestions: out.slice(0, 10), hint: number && out.every((o) => o.kind !== 'address') ? `No sale recorded at ${number} ${titleCase(streetStr)}. Showing the street instead.` : undefined };
}
