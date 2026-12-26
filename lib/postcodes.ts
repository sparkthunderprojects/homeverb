import { SITE_URL } from '@/lib/site';

/** Homeverb's own postcode lookup, built from the ONS Postcode Directory (February 2025): public/postcodes/<district>.json and la.json.
 *  Postcodes created after that file are not in it, so the *WithFallback helpers ask postcodes.io for those. */
type Dist = { o: string; b: [number, number]; u: string[]; a: number[]; n: number[]; l: number[] };
type LaList = { codes: string[]; names: string[] };
export type PostcodeInfo = { pc: string; lat: number; lng: number; laCode: string | null; laName: string | null };

const base = () => (typeof window === 'undefined' ? SITE_URL : '');
const distCache = new Map<string, Promise<Dist | null>>();
let laCache: Promise<LaList | null> | null = null;

const POSTCODE = /^([A-Z]{1,2}\d[A-Z\d]?)(\d[A-Z]{2})$/;
const OUTCODE = /^[A-Z]{1,2}\d[A-Z\d]?$/;

export function splitPostcode(raw: string): { out: string; inn: string } | null {
  const m = (raw || '').toUpperCase().replace(/\s+/g, '').match(POSTCODE);
  return m ? { out: m[1], inn: m[2] } : null;
}
export const isOutcode = (raw: string) => OUTCODE.test((raw || '').toUpperCase().replace(/\s+/g, ''));

function getDistrict(out: string): Promise<Dist | null> {
  let p = distCache.get(out);
  if (!p) {
    p = fetch(`${base()}/postcodes/${out}.json`).then((r) => (r.ok ? (r.json() as Promise<Dist>) : null)).catch(() => null);
    distCache.set(out, p);
  }
  return p;
}
function getLa(): Promise<LaList | null> {
  if (!laCache) laCache = fetch(`${base()}/postcodes/la.json`).then((r) => (r.ok ? (r.json() as Promise<LaList>) : null)).catch(() => null);
  return laCache;
}
const at = (d: Dist, i: number) => ({ lat: (d.b[0] + d.a[i]) / 1e5, lng: (d.b[1] + d.n[i]) / 1e5 });

/** One full postcode from the local data. Null when it is not in the February 2025 file. */
export async function lookupPostcode(raw: string): Promise<PostcodeInfo | null> {
  const s = splitPostcode(raw);
  if (!s) return null;
  const [d, la] = await Promise.all([getDistrict(s.out), getLa()]);
  if (!d) return null;
  const i = d.u.indexOf(s.inn);
  if (i < 0) return null;
  const code = la?.codes[d.l[i]] ?? null;
  return { pc: `${s.out} ${s.inn}`, ...at(d, i), laCode: code, laName: la?.names[d.l[i]] || null };
}

/** The middle of a postcode district and the council area most of its postcodes are in. */
export async function lookupOutcode(raw: string): Promise<{ out: string; lat: number; lng: number; laCode: string | null; laName: string | null; count: number } | null> {
  const out = (raw || '').toUpperCase().replace(/\s+/g, '');
  if (!OUTCODE.test(out)) return null;
  const [d, la] = await Promise.all([getDistrict(out), getLa()]);
  if (!d || !d.u.length) return null;
  let sa = 0, sn = 0;
  const tally = new Map<number, number>();
  for (let i = 0; i < d.u.length; i++) { sa += d.a[i]; sn += d.n[i]; tally.set(d.l[i], (tally.get(d.l[i]) || 0) + 1); }
  const top = Array.from(tally.entries()).sort((x, y) => y[1] - x[1])[0][0];
  return { out, lat: (d.b[0] + sa / d.u.length) / 1e5, lng: (d.b[1] + sn / d.u.length) / 1e5, laCode: la?.codes[top] ?? null, laName: la?.names[top] || null, count: d.u.length };
}

/** Many full postcodes at once (keys are compact upper-case, e.g. RG145AB). Those not in the local file are left out. */
export async function lookupMany(codes: string[]): Promise<Map<string, PostcodeInfo>> {
  const res = new Map<string, PostcodeInfo>();
  const byOut = new Map<string, string[]>();
  for (const c of codes) {
    const s = splitPostcode(c);
    if (s) (byOut.get(s.out) || byOut.set(s.out, []).get(s.out)!).push(s.inn);
  }
  const la = await getLa();
  await Promise.all(Array.from(byOut.entries()).map(async ([out, inns]) => {
    const d = await getDistrict(out);
    if (!d) return;
    for (const inn of inns) {
      const i = d.u.indexOf(inn);
      if (i >= 0) res.set(out + inn, { pc: `${out} ${inn}`, ...at(d, i), laCode: la?.codes[d.l[i]] ?? null, laName: la?.names[d.l[i]] || null });
    }
  }));
  return res;
}

async function ioOne(compact: string): Promise<PostcodeInfo | null> {
  try {
    const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(compact)}`);
    if (!r.ok) return null;
    const j: any = await r.json();
    const x = j.result;
    if (x?.latitude == null) return null;
    const s = splitPostcode(compact);
    return { pc: s ? `${s.out} ${s.inn}` : compact, lat: x.latitude, lng: x.longitude, laCode: x.codes?.admin_district ?? null, laName: x.admin_district ?? null };
  } catch { return null; }
}

/** Local first, then postcodes.io for postcodes newer than the local file. */
export async function lookupPostcodeWithFallback(raw: string): Promise<PostcodeInfo | null> {
  const local = await lookupPostcode(raw);
  if (local) return local;
  const s = splitPostcode(raw);
  return s ? ioOne(s.out + s.inn) : null;
}

/** Local first; postcodes not found locally (at most 300) go to postcodes.io in batches of 100. */
export async function lookupManyWithFallback(codes: string[]): Promise<Map<string, PostcodeInfo>> {
  const res = await lookupMany(codes);
  const missing = Array.from(new Set(codes.map((c) => c.toUpperCase().replace(/\s+/g, '')).filter((c) => POSTCODE.test(c) && !res.has(c)))).slice(0, 300);
  for (let i = 0; i < missing.length; i += 100) {
    const batch = missing.slice(i, i + 100);
    try {
      const r = await fetch('https://api.postcodes.io/postcodes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postcodes: batch }), signal: AbortSignal.timeout(8000) });
      if (!r.ok) continue;
      const j: any = await r.json();
      for (const it of j.result || []) {
        const x = it.result;
        const key = String(it.query || '').toUpperCase().replace(/\s+/g, '');
        const s = splitPostcode(key);
        if (x?.latitude != null && s) res.set(key, { pc: `${s.out} ${s.inn}`, lat: x.latitude, lng: x.longitude, laCode: x.codes?.admin_district ?? null, laName: x.admin_district ?? null });
      }
    } catch {}
  }
  return res;
}

/** The nearest postcodes in the same district to this one (not itself), for "also in this area" links. */
export async function nearbyPostcodes(raw: string, n = 12): Promise<{ pc: string; miles: number }[]> {
  const s = splitPostcode(raw);
  if (!s) return [];
  const d = await getDistrict(s.out);
  if (!d) return [];
  const me = d.u.indexOf(s.inn);
  if (me < 0) return [];
  const here = at(d, me);
  const cos = Math.cos((here.lat * Math.PI) / 180);
  const out: { pc: string; miles: number }[] = [];
  for (let i = 0; i < d.u.length; i++) {
    if (i === me) continue;
    const p = at(d, i);
    const dy = (p.lat - here.lat) * 69, dx = (p.lng - here.lng) * 69 * cos;
    out.push({ pc: `${s.out} ${d.u[i]}`, miles: Math.sqrt(dx * dx + dy * dy) });
  }
  return out.sort((a, b) => a.miles - b.miles).slice(0, n);
}
