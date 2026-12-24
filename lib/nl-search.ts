/**
 * Plain-English property search ("3 bed house with a garden near Leeds under £350k").
 *
 * Pure functions, safe to run in the browser or on the edge. The rules below do almost all the work
 * for free and instantly. Only when they cannot make sense of a longer sentence does the caller ask
 * /api/search-ai (Cloudflare Workers AI), and that answer goes through the same `sanitise` step.
 */

export type NLParams = {
  listing_type?: 'sale' | 'rent';
  location?: string;
  radius?: string;
  bedrooms?: string;
  max_bedrooms?: string;
  min_price?: string;
  max_price?: string;
  property_type?: string;
  keywords?: string;
  tenure?: string;
  chain_free?: string;
  new_home?: string;
  reduced?: string;
  open_house?: string;
};

export type NLResult = {
  params: NLParams;
  /** Short human labels for what was understood, e.g. "3 bed", "under £350k". */
  chips: string[];
  /** Something the user asked for that we deliberately do not filter on. */
  notice: string;
  /** Words we could not place; if there are several the caller may ask the AI. */
  leftover: string[];
  /** How many filters (not counting location) were found. */
  found: number;
};

export const VALID_TYPES = ['detached', 'semi-detached', 'terraced', 'flat', 'bungalow', 'maisonette', 'land', 'commercial'];
const RADII = [0.25, 0.5, 1, 3, 5, 10, 15, 20, 30, 40];

/** Things we do not filter on: area quality, catchments, crime, who lives nearby. */
export const STEERING =
  /\b(good|great|best|nice|safe|safer|safest|bad|rough|posh|dodgy|desirable|decent|outstanding)\b[^,.]{0,25}\b(schools?|areas?|neighbou?rhoods?|streets?|estates?|catchments?)\b|\bschools?\b|\bcatchments?\b|\bcrime\b|\bsafe\b|\bdangerous\b|\bneighbou?rs?\b|\bfamily[- ]friendly\b|\b(muslim|christian|jewish|hindu|sikh|asian|black|white|immigrants?|foreigners?|gay|lgbt\w*|disabled|single mums?|benefits?)\b/i;

export const STEER_NOTICE =
  "We can't filter by school catchments or by how safe or nice an area is, so we left that out. Each home's page shows nearby schools and official crime figures.";

const WORD_NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };

// phrase to look for -> keyword stored in the keyword filter (homes must mention it)
const FEATURES: [RegExp, string][] = [
  [/\b(?:with (?:a |an )?|has (?:a |an )?)?(?:private |large |big |south facing )?gardens?\b/, 'garden'],
  [/\b(?:off[- ]?street |allocated |private )?parking\b/, 'parking'],
  [/\bdriveway\b/, 'driveway'],
  [/\bgarage\b/, 'garage'],
  [/\bbalcon(?:y|ies)\b/, 'balcony'],
  [/\bconservatory\b/, 'conservatory'],
  [/\ben[- ]?suite\b/, 'en-suite'],
  [/\bfire ?place\b|\bwood burner\b|\blog burner\b/, 'fireplace'],
  [/\bsouth[- ]facing\b/, 'south facing'],
  [/\butility\b/, 'utility'],
  [/\bstudy\b|\bhome office\b/, 'study'],
  [/\bpatio\b/, 'patio'],
  [/\bannex(?:e)?\b/, 'annexe'],
  [/\bcellar\b|\bbasement\b/, 'cellar'],
  [/\bloft\b/, 'loft'],
  [/\bswimming pool\b|\bpool\b/, 'pool'],
  [/\blift\b/, 'lift'],
  [/\bporter\b|\bconcierge\b/, 'concierge'],
  [/\bpets? (?:friendly|allowed|welcome)\b|\bpet friendly\b/, 'pets'],
  [/\bunfurnished\b/, 'unfurnished'],
  [/\bfurnished\b/, 'furnished'],
  [/\bopen[- ]plan\b/, 'open plan'],
  [/\bnew kitchen\b|\bmodern kitchen\b|\brefitted kitchen\b/, 'kitchen'],
  [/\bsea views?\b|\bsea\b/, 'sea'],
  [/\bcanal\b/, 'canal'],
  [/\bwoodland\b|\bcountryside\b/, 'countryside'],
];

const STOP = new Set(
  ('a an the in near around close to of for and or with without that which has have having is are be at on by from me my i we you looking look find show want need wanted would like please ' +
    'home homes house houses property properties place places flat flats apartment apartments bungalow bungalows ' +
    'sale rent buy buying let letting rental bed beds bedroom bedrooms br bd bath baths pcm pm month under below over above max min up less more than least most about around within miles mile ' +
    'budget price priced new build builds only some any good nice really very big large small lovely cheap affordable modern spacious period luxury').split(' '),
);

function parseAmount(num: string, suffix?: string): number {
  let n = parseFloat(num.replace(/,/g, ''));
  const s = (suffix || '').toLowerCase();
  if (s === 'k' || s === 'thousand' || s === 'grand') n *= 1000;
  else if (s === 'm' || s === 'mil' || s === 'million') n *= 1000000;
  return Math.round(n);
}

function short(n: number, rent: boolean): string {
  if (rent) return `£${n.toLocaleString('en-GB')}`;
  if (n >= 1000000) return `£${+(n / 1000000).toFixed(2)}m`;
  if (n >= 1000) return `£${Math.round(n / 1000)}k`;
  return `£${n}`;
}

const titleCase = (s: string) => s.replace(/\b([a-z])([a-z']*)/g, (_, a, b) => a.toUpperCase() + b).replace(/\bUpon\b/g, 'upon').replace(/\bOn\b/g, 'on').replace(/\bThe\b/g, 'the');
const POSTCODE = /\b([a-z]{1,2}\d[a-z\d]?)\s*(\d[a-z]{2})?\b/i;

/** Rule-based reading of a search sentence. `defaultType` is used only to decide how to read bare prices. */
export function parseSearch(input: string, defaultType: 'sale' | 'rent' = 'sale'): NLResult {
  let s = ` ${input.toLowerCase().replace(/[“”"]/g, ' ').replace(/\s+/g, ' ').trim()} `;
  const params: NLParams = {};
  const chips: string[] = [];
  let found = 0;
  let notice = '';
  const take = (re: RegExp): RegExpMatchArray | null => {
    const m = s.match(re);
    if (m) s = s.replace(m[0], ' ');
    return m;
  };

  if (STEERING.test(s)) {
    notice = STEER_NOTICE;
    s = s.replace(new RegExp(STEERING.source, 'gi'), ' ');
  }

  // sale or rent
  if (take(/\b(to rent|for rent|to let|for let|rental|rentals|renting|pcm|per month|per calendar month|a month)\b/)) {
    params.listing_type = 'rent';
    chips.push('To rent');
  } else if (take(/\b(for sale|to buy|buying|to purchase)\b/)) {
    params.listing_type = 'sale';
    chips.push('For sale');
  }
  const rent = (params.listing_type || defaultType) === 'rent';

  // bedrooms
  let m: RegExpMatchArray | null;
  if ((m = take(/\bstudio\b/))) {
    params.bedrooms = '0';
    params.max_bedrooms = '0';
    params.property_type = 'flat';
    chips.push('Studio');
    found++;
  }
  const words = Object.keys(WORD_NUM).join('|');
  if ((m = take(new RegExp(`\\b(?:at least|minimum of|minimum|min|from)\\s+(\\d+|${words})\\s*\\+?\\s*(?:bed|beds|bedroom|bedrooms|br|bd)\\b`)))) {
    const n = WORD_NUM[m[1]] ?? Number(m[1]);
    params.bedrooms = String(n);
    chips.push(`${n}+ bed`);
    found++;
  } else if ((m = take(new RegExp(`\\b(?:up to|max|maximum|no more than|at most)\\s+(\\d+|${words})\\s*(?:bed|beds|bedroom|bedrooms|br|bd)\\b`)))) {
    const n = WORD_NUM[m[1]] ?? Number(m[1]);
    params.max_bedrooms = String(n);
    chips.push(`up to ${n} bed`);
    found++;
  } else if ((m = take(new RegExp(`\\b(\\d+)\\s*(?:-|to)\\s*(\\d+)\\s*(?:bed|beds|bedroom|bedrooms|br|bd)\\b`)))) {
    params.bedrooms = m[1];
    params.max_bedrooms = m[2];
    chips.push(`${m[1]}-${m[2]} bed`);
    found++;
  } else if ((m = take(new RegExp(`\\b(\\d+|${words})\\s*(\\+|plus|or more)?\\s*(?:-\\s*)?(?:bed|beds|bedroom|bedrooms|br|bd)\\b`)))) {
    const n = WORD_NUM[m[1]] ?? Number(m[1]);
    params.bedrooms = String(n);
    if (m[2]) chips.push(`${n}+ bed`);
    else {
      params.max_bedrooms = String(n);
      chips.push(`${n} bed`);
    }
    found++;
  }

  // radius: "within 5 miles of X" (a "near X" radius is worked out once the place is known)
  let radius = 0;
  if ((m = take(/\bwithin\s+(\d+(?:\.\d+)?)\s*(?:miles?|mi)\s*(?:of|from)?\b/))) {
    const want = Number(m[1]);
    radius = RADII.reduce((best, r) => (Math.abs(r - want) < Math.abs(best - want) ? r : best), RADII[0]);
  }

  // price
  const amt = '£?\\s*(\\d[\\d,]*(?:\\.\\d+)?)\\s*(?:(k|m|mil|million|thousand|grand)(?![a-z]))?';
  const between = s.match(new RegExp(`\\b(?:between\\s+)?${amt}\\s*(?:-|to|and)\\s*${amt}\\s*(?:pcm|pm|a month)?(?=\\s|$)`));
  const isMoney = (num: string, suf?: string, hasPound?: boolean) => hasPound || !!suf || Number(num.replace(/,/g, '')) >= (rent ? 250 : 20000);
  if (between && isMoney(between[1], between[2] || between[4], between[0].includes('£')) && isMoney(between[3], between[4], between[0].includes('£')) && !/\bbed/.test(between[0])) {
    const sufA = between[2] || (between[4] && Number(between[1]) < Number(between[3]) && Number(between[1]) < 1000 ? between[4] : '');
    const a = parseAmount(between[1], sufA);
    const b = parseAmount(between[3], between[4]);
    params.min_price = String(Math.min(a, b));
    params.max_price = String(Math.max(a, b));
    s = s.replace(between[0], ' ');
    chips.push(`${short(Math.min(a, b), rent)} to ${short(Math.max(a, b), rent)}`);
    found++;
  } else {
    const maxRe = new RegExp(`\\b(?:under|below|up to|upto|max(?:imum)?(?: of)?|less than|no more than|not more than|budget(?: of)?|around|about|for)\\s+${amt}`);
    const minRe = new RegExp(`\\b(?:over|above|from|min(?:imum)?(?: of)?|more than|at least|starting at)\\s+${amt}`);
    if ((m = s.match(maxRe)) && isMoney(m[1], m[2], m[0].includes('£'))) {
      s = s.replace(m[0], ' ');
      params.max_price = String(parseAmount(m[1], m[2]));
      chips.push(`under ${short(Number(params.max_price), rent)}`);
      found++;
    }
    if ((m = s.match(minRe)) && isMoney(m[1], m[2], m[0].includes('£'))) {
      s = s.replace(m[0], ' ');
      params.min_price = String(parseAmount(m[1], m[2]));
      chips.push(`over ${short(Number(params.min_price), rent)}`);
      found++;
    }
    if (!params.max_price && !params.min_price) {
      const bare = s.match(new RegExp(`(?:£\\s*(\\d[\\d,]*(?:\\.\\d+)?)\\s*(k|m|mil|million|thousand|grand)?(?![a-z])|\\b(\\d[\\d,]*(?:\\.\\d+)?)\\s*(k|m|mil|million|thousand|grand)\\b|\\b(\\d[\\d,]{2,})\\s*(?:pcm|pm|a month)\\b)`));
      if (bare) {
        const num = bare[1] || bare[3] || bare[5];
        const suf = bare[2] || bare[4];
        if (isMoney(num, suf, bare[0].includes('£'))) {
          s = s.replace(bare[0], ' ');
          params.max_price = String(parseAmount(num, suf));
          chips.push(`under ${short(Number(params.max_price), rent)}`);
          found++;
        }
      }
    }
  }

  // property type
  const types: string[] = [];
  const addType = (t: string, label: string) => {
    if (!types.includes(t)) {
      types.push(t);
      chips.push(label);
    }
  };
  if (take(/\bsemi[- ]?detached\b|\bsemi\b/)) addType('semi-detached', 'Semi-detached');
  if (take(/\bdetached\b/)) addType('detached', 'Detached');
  if (take(/\bterrace[d]?\b|\bterraces\b|\btown ?houses?\b|\bmews\b/)) addType('terraced', 'Terraced');
  if (take(/\bflats?\b|\bapartments?\b/)) addType('flat', 'Flat');
  if (take(/\bbungalows?\b/)) addType('bungalow', 'Bungalow');
  if (take(/\bmaisonettes?\b/)) addType('maisonette', 'Maisonette');
  if (take(/\bland\b|\bplots?\b/)) addType('land', 'Land');
  if (!types.length && take(/\bhouses?\b|\bfamily homes?\b/)) {
    types.push('detached', 'semi-detached', 'terraced');
    chips.push('House');
  }
  if (params.property_type) {
    for (const t of params.property_type.split(',')) if (!types.includes(t)) types.push(t);
  }
  if (types.length) {
    params.property_type = types.join(',');
    found++;
  }

  // flags
  if (take(/\bchain[- ]free\b|\bno (?:onward )?chain\b/)) { params.chain_free = '1'; chips.push('Chain free'); found++; }
  if (take(/\bnew[- ]?builds?\b|\bnew homes?\b|\bnewly built\b/)) { params.new_home = '1'; chips.push('New home'); found++; }
  if (take(/\bprice reduced\b|\breduced\b|\breductions?\b/)) { params.reduced = '1'; chips.push('Reduced'); found++; }
  if (take(/\bopen house\b|\bopen days?\b/)) { params.open_house = '1'; chips.push('Open house'); found++; }
  if (take(/\bfreehold\b/)) { params.tenure = 'freehold'; chips.push('Freehold'); found++; }
  else if (take(/\bleasehold\b/)) { params.tenure = 'leasehold'; chips.push('Leasehold'); found++; }

  // features -> keywords (homes must mention all of them; the filter takes at most three)
  const kws: string[] = [];
  for (const [re, kw] of FEATURES) {
    if (kws.length >= 3) break;
    const hit = s.match(re);
    if (hit) {
      s = s.replace(hit[0], ' ');
      if (!kws.includes(kw)) kws.push(kw);
    }
  }
  if (kws.length) {
    params.keywords = kws.join(',');
    for (const k of kws) chips.push(`mentions “${k}”`);
    found++;
  }

  // location: what is left once the filters are taken out
  let loc = '';
  const rest = s.replace(/[,;:!?()]/g, ' ').replace(/\s+/g, ' ').trim();
  const afterIn = rest.match(/\b(?:in|at|of|from)\s+(.+)$/);
  const candidate = (afterIn ? afterIn[1] : rest).split(' ').filter(Boolean);
  const leftover: string[] = [];
  const pc = rest.match(POSTCODE);
  if (pc && /\d/.test(pc[0]) && /^[a-z]{1,2}\d[a-z\d]?(\s*\d[a-z]{2})?$/i.test(pc[0].trim())) {
    loc = pc[0].trim().toUpperCase().replace(/^([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})$/, '$1 $2');
    for (const w of rest.replace(pc[0], ' ').split(' ')) if (w && !STOP.has(w)) leftover.push(w);
  } else {
    // keep joiners that sit between two place words: "stoke on trent", "newcastle upon tyne"
    const joiners = new Set(['on', 'upon', 'le', 'de', 'cum', 'in']);
    const words2 = candidate.filter((w, i) => {
      if (joiners.has(w)) return i > 0 && i < candidate.length - 1 && !STOP.has(candidate[i - 1]) && !STOP.has(candidate[i + 1]);
      return !STOP.has(w);
    });
    const clean = words2.filter((w) => /^[a-z0-9'.-]+$/.test(w));
    if (clean.length && clean.length <= 4) loc = titleCase(clean.join(' '));
    else if (clean.length > 4) {
      loc = titleCase(clean.slice(0, 3).join(' '));
      leftover.push(...clean.slice(3));
    }
  }
  if (loc && !radius && new RegExp(`\\b(?:near|nearby|near to|around|close to)\\s+(?:the\\s+)?${loc.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(input.toLowerCase())) radius = 3;
  if (loc) {
    params.location = loc;
    if (radius) {
      params.radius = String(radius);
      chips.push(radius === 3 && !/within/.test(input.toLowerCase()) ? `near ${loc}` : `within ${radius} mi of ${loc}`);
    } else chips.push(`in ${loc}`);
  }

  return { params, chips, notice, leftover: leftover.slice(0, 8), found };
}

/** Is this just a place or postcode, so the normal search should handle it untouched? */
export function isPlainPlace(q: string, r: NLResult): boolean {
  return r.found === 0 && !r.notice && !r.params.listing_type && r.chips.length <= 1;
}

/** Keep only values the results page understands. Used on every result, including the AI's. */
export function sanitise(raw: any): NLParams {
  const out: NLParams = {};
  if (!raw || typeof raw !== 'object') return out;
  const str = (v: any, max = 60) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[<>"`\\%*,()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
  const int = (v: any, lo: number, hi: number) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) && n >= lo && n <= hi ? String(n) : '';
  };
  if (raw.listing_type === 'sale' || raw.listing_type === 'rent') out.listing_type = raw.listing_type;
  const loc = str(raw.location, 60);
  if (loc && /[a-z0-9]/i.test(loc) && !STEERING.test(loc)) out.location = loc;
  const rad = Number(raw.radius);
  if (out.location && RADII.includes(rad)) out.radius = String(rad);
  const b = int(raw.bedrooms, 0, 10);
  if (b) out.bedrooms = b;
  else if (raw.bedrooms === 0 || raw.bedrooms === '0') out.bedrooms = '0';
  const mb = int(raw.max_bedrooms, 0, 10);
  if (mb) out.max_bedrooms = mb;
  else if (raw.max_bedrooms === 0 || raw.max_bedrooms === '0') out.max_bedrooms = '0';
  const minP = int(raw.min_price, 0, 50_000_000);
  const maxP = int(raw.max_price, 0, 50_000_000);
  if (minP && minP !== '0') out.min_price = minP;
  if (maxP && maxP !== '0') out.max_price = maxP;
  if (out.min_price && out.max_price && Number(out.min_price) > Number(out.max_price)) [out.min_price, out.max_price] = [out.max_price, out.min_price];
  const types = (Array.isArray(raw.property_type) ? raw.property_type : String(raw.property_type || '').split(',')).map((t: any) => String(t).trim().toLowerCase()).filter((t: string) => VALID_TYPES.includes(t));
  if (types.length) out.property_type = Array.from(new Set(types)).join(',');
  // listings say "garden", not "big garden": reduce each phrase to a feature word the listing text would contain
  const canon = (k: string): string => {
    for (const [re, kw] of FEATURES) if (re.test(k)) return kw;
    const w = k.split(' ').filter((x) => x.length >= 4 && !STOP.has(x));
    return w.length === 1 ? w[0] : '';
  };
  const kws = Array.from(
    new Set(
      (Array.isArray(raw.keywords) ? raw.keywords : String(raw.keywords || '').split(','))
        .map((k: any) => canon(str(k, 30).toLowerCase()))
        .filter((k: string) => k.length >= 3 && !STEERING.test(k)),
    ),
  ).slice(0, 3);
  if (kws.length) out.keywords = kws.join(',');
  if (raw.tenure === 'freehold' || raw.tenure === 'leasehold') out.tenure = raw.tenure;
  for (const f of ['chain_free', 'new_home', 'reduced', 'open_house'] as const) if (raw[f] === true || raw[f] === '1' || raw[f] === 1) out[f] = '1';
  return out;
}

/** Labels for a sanitised parameter set (used when the AI did the reading). */
export function chipsFor(p: NLParams, defaultType: 'sale' | 'rent' = 'sale'): string[] {
  const rent = (p.listing_type || defaultType) === 'rent';
  const c: string[] = [];
  if (p.listing_type) c.push(p.listing_type === 'rent' ? 'To rent' : 'For sale');
  if (p.bedrooms && p.max_bedrooms && p.bedrooms === p.max_bedrooms) c.push(p.bedrooms === '0' ? 'Studio' : `${p.bedrooms} bed`);
  else {
    if (p.bedrooms) c.push(`${p.bedrooms}+ bed`);
    if (p.max_bedrooms) c.push(`up to ${p.max_bedrooms} bed`);
  }
  if (p.min_price) c.push(`over ${short(Number(p.min_price), rent)}`);
  if (p.max_price) c.push(`under ${short(Number(p.max_price), rent)}`);
  if (p.property_type) c.push(p.property_type.split(',').join(' / '));
  if (p.keywords) for (const k of p.keywords.split(',')) c.push(`mentions “${k}”`);
  if (p.tenure) c.push(p.tenure === 'freehold' ? 'Freehold' : 'Leasehold');
  if (p.chain_free) c.push('Chain free');
  if (p.new_home) c.push('New home');
  if (p.reduced) c.push('Reduced');
  if (p.open_house) c.push('Open house');
  if (p.location) c.push(p.radius ? `within ${p.radius} mi of ${p.location}` : `in ${p.location}`);
  return c;
}

export const NL_KEYS = ['listing_type', 'location', 'radius', 'bedrooms', 'max_bedrooms', 'min_price', 'max_price', 'property_type', 'keywords', 'tenure', 'chain_free', 'new_home', 'reduced', 'open_house'] as const;

/**
 * Turn a typed sentence into results-page parameters. Returns null when it is just a place name or
 * postcode (the caller then does its normal search). Asks the AI only for longer sentences the rules
 * could not read. Never throws.
 */
export async function smartParams(q: string, defaultType: 'sale' | 'rent' = 'sale'): Promise<{ params: NLParams; notice: string } | null> {
  const text = q.trim();
  if (text.length < 3) return null;
  const r = parseSearch(text, defaultType);
  if (isPlainPlace(text, r)) return null;
  const words = text.split(/\s+/).length;
  const unclear = (r.leftover.length >= 2 && words >= 5) || (r.found === 0 && !r.params.location && words >= 4);
  if (unclear) {
    try {
      const res = await fetch('/api/search-ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: text.slice(0, 240), type: defaultType }) });
      if (res.ok) {
        const j: any = await res.json();
        const p = sanitise(j?.params);
        if (Object.keys(p).length) {
          // the rules' reading wins where it found something clear; the AI fills the gaps and names the place.
          // The AI is never trusted to pick sale/rent or the property type, which it tends to guess.
          const merged: NLParams = { ...r.params };
          if (p.location) { merged.location = p.location; if (p.radius) merged.radius = p.radius; else delete merged.radius; }
          if (p.keywords) merged.keywords = p.keywords;
          for (const k of ['bedrooms', 'max_bedrooms', 'min_price', 'max_price', 'tenure', 'chain_free', 'new_home', 'reduced', 'open_house'] as const) if (!merged[k] && p[k]) merged[k] = p[k];
          return { params: merged, notice: r.notice || String(j?.notice || '').slice(0, 300) };
        }
      }
    } catch {
      /* fall through to the rules */
    }
  }
  if (!Object.keys(r.params).length && !r.notice) return null;
  return { params: r.params, notice: r.notice };
}
