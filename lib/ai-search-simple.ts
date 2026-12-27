import { parseSearch } from '@/lib/nl-search';

/** Plain-English readers for the commercial and student search boxes. Rules only: no AI call, no cost, nothing guessed. */

const num = (s: string) => Number(s.replace(/[,\s]/g, '')) * (/k$/i.test(s.trim()) ? 1000 : 1);

const USES: [string, RegExp][] = [
  ['office', /\boffices?\b/], ['retail', /\b(shops?|retail|showroom|high street)\b/], ['industrial', /\b(warehouses?|industrial|units?|factory|workshop|storage)\b/],
  ['leisure', /\b(restaurants?|cafes?|pubs?|bars?|hotels?|leisure|gym)\b/], ['medical', /\b(medical|clinic|surgery|dental|school|nursery|education)\b/],
  ['land', /\b(land|development site|plot)\b/], ['mixed', /\bmixed[- ]use\b/],
];

export function commercialParams(text: string): URLSearchParams {
  const t = ` ${text.toLowerCase()} `;
  const p = new URLSearchParams();
  p.set('listing_type', /\b(to let|for rent|rent|lease|leasehold to let|let)\b/.test(t) && !/\bfor sale\b/.test(t) ? 'rent' : 'sale');
  for (const [u, re] of USES) if (re.test(t)) { p.set('use', u); break; }
  const range = t.match(/(\d[\d,]*)\s*(?:-|to)\s*(\d[\d,]*)\s*(?:sq\.? ?ft|sqft|square feet)/);
  const max = t.match(/(?:under|up to|max(?:imum)?|below|no more than)\s*(\d[\d,]*)\s*(?:sq\.? ?ft|sqft|square feet)/);
  const min = t.match(/(?:over|at least|min(?:imum)?|above|more than)\s*(\d[\d,]*)\s*(?:sq\.? ?ft|sqft|square feet)/);
  if (range) { p.set('min_sqft', String(num(range[1]))); p.set('max_sqft', String(num(range[2]))); }
  else { if (min) p.set('min_sqft', String(num(min[1]))); if (max) p.set('max_sqft', String(num(max[1]))); }
  const price = t.match(/(?:under|up to|below|max(?:imum)?)\s*£\s*(\d[\d,.]*\s*[km]?)\b/);
  if (price) { const v = /m$/i.test(price[1].trim()) ? Number(price[1].replace(/[^\d.]/g, '')) * 1_000_000 : num(price[1]); if (v > 0) p.set('max_price', String(Math.round(v))); }
  // the place: the rules reader finds towns and postcodes; fall back to what follows "in" or "near"
  const m = t.match(/\b(?:in|near|around|within)\s+([a-z][a-z\s'-]{2,30}?)(?=\s+(?:under|over|up to|at least|to let|for sale|with|from|min|max|below|above|£)|\s+\d|\s*$)/);
  let loc = (m?.[1] || '').trim();
  if (!loc) {
    const cleaned = t.replace(/\d[\d,]*\s*(?:-|to)?\s*\d*[\d,]*\s*(?:sq\.? ?ft|sqft|square feet)/g, ' ').replace(/(?:under|up to|over|below)\s*£?\s*[\d,.]+\s*[km]?/g, ' ').replace(/\b(offices?|shops?|retail|warehouses?|industrial|units?|to let|for sale|for rent|small|large)\b/g, ' ');
    loc = parseSearch(cleaned, 'sale').params.location || '';
  }
  if (loc) p.set('location', loc.replace(/\b\w/g, (c) => c.toUpperCase()));
  return p;
}

export type Uni = { slug: string; name: string };
export function studentParams(text: string, unis: Uni[]): URLSearchParams {
  const t = ` ${text.toLowerCase()} `;
  const p = new URLSearchParams();
  p.set('mode', /\b(halls?|pbsa|purpose[- ]built)\b/.test(t) ? 'pbsa' : /\b(rooms?|studio room|flatshare|house ?share)\b/.test(t) ? 'rooms' : 'whole');
  const short = (n: string) => n.toLowerCase().replace(/^the university of /, '').replace(/^university of /, '').replace(/ university$/, '').trim();
  const hit = [...unis].sort((a, b) => b.name.length - a.name.length).find((u) => t.includes(` ${u.name.toLowerCase()} `) || (short(u.name).length > 3 && t.includes(short(u.name))));
  if (hit) p.set('university', hit.slug);
  const pw = t.match(/(?:under|up to|below|max(?:imum)?|less than)\s*£?\s*(\d{2,3})\b(?:\s*(?:a|per|\/|p)\s*(?:week|w|pw))?/) || t.match(/£\s*(\d{2,3})\s*(?:a|per|\/)?\s*(?:week|pw)/);
  if (pw) p.set('max_pw', String(Number(pw[1])));
  if (/\bbills? (?:included|inclusive)|all bills\b|\binclusive of bills\b/.test(t)) p.set('bills', '1');
  if (/\ben[- ]?suite\b/.test(t)) p.set('ensuite', '1');
  if (/\bno guarantor|without a guarantor|guarantor[- ]free\b/.test(t)) p.set('no_guarantor', '1');
  if (/\binternational\b/.test(t)) p.set('intl', '1');
  const walk = t.match(/(\d{1,2})\s*(?:min(?:ute)?s?)\s*(?:walk|walking)/);
  if (walk && hit) { const m = Number(walk[1]); p.set('within', m <= 10 ? 'walk-10' : m <= 20 ? 'walk-20' : 'bike-25'); }
  return p;
}
