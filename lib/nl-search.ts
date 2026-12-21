/** Rule-based plain-English search. No AI service, no cost, runs on the server. */
export type NLResult = { params: Record<string, string>; understood: boolean };

const TYPE_WORDS: [RegExp, string][] = [
  [/\bsemi[- ]?detached\b/, 'semi-detached'],
  [/\bdetached\b/, 'detached'],
  [/\bterrace[d]?\b/, 'terraced'],
  [/\b(flats?|apartments?)\b/, 'flat'],
  [/\bbungalows?\b/, 'bungalow'],
  [/\bmaisonettes?\b/, 'maisonette'],
];

function money(n: string, k?: string, m?: string): number {
  let v = Number(n.replace(/,/g, ''));
  if (k) v *= 1000;
  if (m) v *= 1_000_000;
  return Math.round(v);
}

const NUM = '£?\\s*(\\d[\\d,]*(?:\\.\\d+)?)\\s*(k|m)?';

export function looksNatural(s: string): boolean {
  const t = s.toLowerCase();
  if (t.split(/\s+/).length < 3) return false;
  return /\b(\d+\s*(bed|br)|under|over|below|up to|between|chain|garden|new build|to rent|for sale|pcm|house|flat|bungalow)\b/.test(t);
}

export function parseNatural(input: string): NLResult {
  let t = ' ' + input.toLowerCase().replace(/\s+/g, ' ').trim() + ' ';
  const params: Record<string, string> = {};
  const keywords: string[] = [];
  let hits = 0;

  const take = (re: RegExp, fn: (m: RegExpMatchArray) => void) => {
    const m = t.match(re);
    if (m) { fn(m); t = t.replace(re, ' '); hits++; }
  };

  take(/\b(to rent|for rent|rentals?|to let|pcm|per month|a month)\b/, () => { params.listing_type = 'rent'; });
  t = t.replace(/\b(pcm|per month|a month|to rent|for rent|to let)\b/g, ' ');
  take(/\b(for sale|to buy)\b/, () => { params.listing_type = 'sale'; });

  take(/\b(\d+)\s*(?:\+\s*)?(?:bed(?:room)?s?|br)\b/, (m) => { params.bedrooms = m[1]; });
  take(/\bstudio\b/, () => { params.property_type = 'flat'; params.max_bedrooms = '0'; });

  take(new RegExp(`\\bbetween\\s*${NUM}\\s*(?:and|to|-)\\s*${NUM}`), (m) => {
    params.min_price = String(money(m[1], m[2]));
    params.max_price = String(money(m[3], m[4]));
  });
  take(new RegExp(`\\b(?:under|below|up to|max(?:imum)?|less than|budget(?: of)?|no more than)\\s*${NUM}`), (m) => { params.max_price = String(money(m[1], m[2])); });
  take(new RegExp(`\\b(?:over|above|from|more than|min(?:imum)?|at least)\\s*${NUM}`), (m) => { params.min_price = String(money(m[1], m[2])); });

  const types: string[] = [];
  for (const [re, v] of TYPE_WORDS) {
    if (re.test(t)) { types.push(v); t = t.replace(re, ' '); hits++; }
  }
  if (!types.length && /\bhouses?\b/.test(t)) { types.push('detached', 'semi-detached', 'terraced'); t = t.replace(/\bhouses?\b/, ' '); hits++; }
  if (types.length) params.property_type = Array.from(new Set([...(params.property_type ? [params.property_type] : []), ...types])).join(',');

  take(/\b(chain[- ]?free|no chain|no onward chain)\b/, () => { params.chain_free = '1'; });
  take(/\b(new[- ]?build|new home|newly built)\b/, () => { params.new_home = '1'; });
  take(/\b(reduced|price drop|price reduced)\b/, () => { params.reduced = '1'; });
  take(/\bfreehold\b/, () => { params.tenure = 'freehold'; });
  take(/\bleasehold\b/, () => { params.tenure = 'leasehold'; });
  take(/\b(long lease|lease over 100|99\+? ?years?)\b/, () => { params.min_lease = '99'; });
  take(/\b(open house|viewing this weekend|open this weekend)\b/, () => { params.open_house = '1'; });

  for (const k of ['garden', 'parking', 'garage', 'balcony', 'conservatory', 'fireplace', 'en[- ]suite', 'driveway', 'annex', 'annexe', 'patio', 'terrace']) {
    const re = new RegExp(`\\b(?:with\\s+(?:a\\s+|an\\s+)?)?${k}\\b`);
    if (re.test(t)) { keywords.push(k.replace('[- ]', ' ').replace('en suite', 'en-suite')); t = t.replace(re, ' '); hits++; }
  }
  if (keywords.length) params.keywords = keywords.slice(0, 3).join(',');

  t = ' ' + t.replace(/[,;.!]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  // what's left: a place, usually after "in" / "near" / "around"
  const place = t.match(/\b(?:in|near|around|at)\s+([a-z][a-z' .-]{1,40}?)(?=\s+(?:with|under|over|and|for|to|from|between|chain|\d)|\s*$)/);
  if (place) {
    params.location = place[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
  } else {
    const pc = input.match(/\b([A-Za-z]{1,2}\d[A-Za-z\d]?\s*\d?[A-Za-z]{0,2})\b/);
    const rest = t.replace(/\b(a|an|the|with|and|in|near|around|me|show|find|looking|for|want|i|houses?|homes?|properties|property)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (rest && rest.split(' ').length <= 4 && /^[a-z' .-]+$/.test(rest)) params.location = rest.replace(/\b\w/g, (c) => c.toUpperCase());
    else if (pc && /\d/.test(pc[1])) params.location = pc[1].toUpperCase();
  }
  if (params.location) hits++;
  if (!params.listing_type) params.listing_type = 'sale';
  return { params, understood: hits >= 2 };
}
