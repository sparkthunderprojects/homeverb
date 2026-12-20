export type MatchPrefs = {
  mode: 'sale' | 'rent';
  location: string;
  budget: number | null;
  minBeds: number | null;
  types: string[];
  musts: string[]; // garden, parking, chain_free, new_home, balcony, ensuite
  priority: 'balanced' | 'value' | 'space' | 'newest';
};

export type MatchRow = {
  id: string;
  title: string | null;
  description: string | null;
  listing_type: string;
  price: number | null;
  display_price: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  property_type: string | null;
  town: string | null;
  postcode: string | null;
  floor_area_sqm: number | null;
  chain_free: boolean | null;
  new_home: boolean | null;
  previous_price: number | null;
  created_at: string | null;
  features: unknown;
  property_images: { url: string; position: number }[];
};

export type Scored = { row: MatchRow; score: number; reasons: string[]; gaps: string[] };

const KEYWORDS: Record<string, { label: string; words: string[] }> = {
  garden: { label: 'a garden', words: ['garden'] },
  parking: { label: 'parking', words: ['parking', 'driveway', 'garage'] },
  balcony: { label: 'a balcony', words: ['balcony', 'terrace'] },
  ensuite: { label: 'an en suite', words: ['en suite', 'ensuite', 'en-suite'] },
};

export const MUST_OPTIONS: { key: string; label: string }[] = [
  { key: 'garden', label: 'Garden' },
  { key: 'parking', label: 'Parking' },
  { key: 'balcony', label: 'Balcony or terrace' },
  { key: 'ensuite', label: 'En suite' },
  { key: 'chain_free', label: 'Chain free' },
  { key: 'new_home', label: 'New home' },
];

function text(r: MatchRow) {
  const f = Array.isArray(r.features) ? (r.features as string[]).join(' ') : '';
  return `${r.title ?? ''} ${r.description ?? ''} ${f}`.toLowerCase();
}

/** Score every listing 0-100 against the person's priorities and say why. */
export function scoreListings(rows: MatchRow[], p: MatchPrefs): Scored[] {
  const pool = rows.filter((r) => r.listing_type === p.mode);
  const psf = pool.map((r) => (r.price && r.floor_area_sqm ? r.price / r.floor_area_sqm : null)).filter((x): x is number => !!x).sort((a, b) => a - b);
  const medianPsf = psf.length ? psf[Math.floor(psf.length / 2)] : null;
  const loc = p.location.trim().toLowerCase();

  const out: Scored[] = [];
  for (const r of pool) {
    let score = 0;
    let max = 0;
    const reasons: string[] = [];
    const gaps: string[] = [];

    // budget (weight 30)
    max += 30;
    if (p.budget && r.price) {
      if (r.price <= p.budget) {
        score += 30;
        reasons.push(`Within your budget${r.price <= p.budget * 0.9 ? ', with room to spare' : ''}`);
      } else if (r.price <= p.budget * 1.1) {
        score += 12;
        gaps.push('Up to 10% over budget');
      } else {
        gaps.push('Over budget');
      }
    } else score += 15;

    // bedrooms (20)
    max += 20;
    if (p.minBeds != null && r.bedrooms != null) {
      if (r.bedrooms >= p.minBeds) {
        score += 20;
        reasons.push(`${r.bedrooms} bedroom${r.bedrooms === 1 ? '' : 's'}`);
      } else gaps.push(`${r.bedrooms} bed, you wanted ${p.minBeds}+`);
    } else score += 10;

    // type (10)
    max += 10;
    if (p.types.length && r.property_type) {
      if (p.types.includes(r.property_type)) {
        score += 10;
        reasons.push(`A ${r.property_type}`);
      } else gaps.push(`A ${r.property_type}`);
    } else score += 5;

    // location (15)
    max += 15;
    if (loc) {
      const hay = `${r.town ?? ''} ${r.postcode ?? ''}`.toLowerCase();
      if (hay.includes(loc)) {
        score += 15;
        reasons.push(`In ${r.town ?? 'your area'}`);
      } else gaps.push(`Not in ${p.location}`);
    } else score += 7;

    // must-haves (25, split across them)
    if (p.musts.length) {
      max += 25;
      const each = 25 / p.musts.length;
      const t = text(r);
      for (const m of p.musts) {
        let has = false;
        if (m === 'chain_free') has = !!r.chain_free;
        else if (m === 'new_home') has = !!r.new_home;
        else has = KEYWORDS[m].words.some((w) => t.includes(w));
        const label = m === 'chain_free' ? 'Chain free' : m === 'new_home' ? 'A new home' : `Mentions ${KEYWORDS[m].label}`;
        if (has) {
          score += each;
          reasons.push(label);
        } else gaps.push(m === 'chain_free' ? 'Not chain free' : m === 'new_home' ? 'Not a new home' : `No mention of ${KEYWORDS[m].label}`);
      }
    }

    let pct = (score / max) * 100;

    // priority nudge (up to +8)
    if (p.priority === 'value' && medianPsf && r.price && r.floor_area_sqm) {
      const ratio = r.price / r.floor_area_sqm / medianPsf;
      if (ratio < 0.95) {
        pct += 8;
        reasons.push('Good value per square foot');
      }
    }
    if (p.priority === 'space' && r.floor_area_sqm) {
      const biggest = Math.max(...pool.map((x) => x.floor_area_sqm ?? 0), 1);
      pct += 8 * (r.floor_area_sqm / biggest);
      reasons.push(`${Math.round(r.floor_area_sqm * 10.764).toLocaleString()} sq ft of space`);
    }
    if (p.priority === 'newest' && r.created_at && Date.now() - new Date(r.created_at).getTime() < 7 * 86400000) {
      pct += 8;
      reasons.push('Just listed');
    }
    if (r.previous_price && r.price && r.previous_price > r.price) reasons.push('Price reduced');

    out.push({ row: r, score: Math.max(0, Math.min(100, Math.round(pct))), reasons, gaps });
  }
  return out.sort((a, b) => b.score - a.score);
}
