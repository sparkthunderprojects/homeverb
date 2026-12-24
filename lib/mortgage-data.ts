/**
 * Server-side reference data for the property-page mortgage widget.
 * - Bank of England quoted household mortgage rates (IADB CSV), cached 24h.
 * - Mortgage Explained lender criteria index (CC BY 4.0), cached 24h.
 * Both fall back to safe defaults so an outage never breaks a property page.
 */

export type FixedYears = 2 | 5;
export type LtvBand = 60 | 75 | 85 | 90 | 95;
export const LTV_BANDS: LtvBand[] = [60, 75, 85, 90, 95];

export type BoeRates = {
  asOfDate: string; // e.g. "Nov 2026"
  live: boolean; // false when the fallback values are in use
  rates: Record<FixedYears, Record<LtvBand, number>>;
  /** bands where the Bank publishes no series and the next band up is used */
  approx: Record<FixedYears, LtvBand[]>;
};

export type LenderScenario = {
  id: string;
  title: string;
  group: string;
  acceptedBy: 'Mainstream' | 'Mainstream and specialist' | 'Specialist' | 'Few lenders' | string;
  sample: string; // e.g. "2 of 7 high street; 2 of 2 specialist"
  maxLtv: number | null; // percent, null when not published
  maxLtvText: string;
  documents: string[];
  notes: string;
  href: string | null;
};

export type LenderCriteria = {
  scenarios: LenderScenario[];
  checked: string | null; // ISO date
  live: boolean;
};

const DAY = 86400;

/* ------------------------------ Bank of England ------------------------------ */

// Verified against the Bank's own series descriptions (monthly, owner-occupier, fixed rate).
// The Bank publishes no 5-year 85% LTV series, so that band uses the 90% series (the cautious choice).
const SERIES: Record<FixedYears, Partial<Record<LtvBand, string>>> = {
  2: { 60: 'IUMZICQ', 75: 'IUMBV34', 85: 'IUMZICR', 90: 'IUMB482', 95: 'IUM2WTL' },
  5: { 60: 'IUMZO27', 75: 'IUMBV42', 90: 'IUMZO28', 95: 'IUM5WTL' },
};

// Last values checked 30 Nov 2026.
const FALLBACK_BOE: BoeRates = {
  asOfDate: 'Nov 2026',
  live: false,
  rates: {
    2: { 60: 5.16, 75: 5.3, 85: 5.4, 90: 5.55, 95: 5.82 },
    5: { 60: 5.01, 75: 5.17, 85: 5.34, 90: 5.34, 95: 5.73 },
  },
  approx: { 2: [], 5: [85] },
};

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function sixMonthsAgo() {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - 6);
  return `${String(d.getUTCDate()).padStart(2, '0')}/${MON[d.getUTCMonth()]}/${d.getUTCFullYear()}`;
}

/** Parse the IADB CSV: skip any preamble, find the DATE header, scan newest to oldest for each series. */
export function parseBoeCsv(text: string): { values: Record<string, number>; asOf: Record<string, string> } {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const h = lines.findIndex((l) => /^DATE\s*,/i.test(l));
  const values: Record<string, number> = {};
  const asOf: Record<string, string> = {};
  if (h < 0) return { values, asOf };
  const cols = lines[h].split(',').map((c) => c.trim());
  for (let i = lines.length - 1; i > h; i--) {
    const cells = lines[i].split(',').map((c) => c.trim());
    for (let c = 1; c < cols.length; c++) {
      const code = cols[c];
      if (code in values) continue;
      const raw = cells[c];
      if (!raw || raw === '..') continue;
      const n = Number(raw);
      if (Number.isFinite(n) && n > 0 && n < 25) {
        values[code] = n;
        asOf[code] = cells[0];
      }
    }
  }
  return { values, asOf };
}

function monthLabel(date: string) {
  const m = date.match(/^\d{1,2}\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/);
  return m ? `${m[1]} ${m[2]}` : '';
}

export async function getBoeRates(): Promise<BoeRates> {
  try {
    const codes = Array.from(new Set([...Object.values(SERIES[2]), ...Object.values(SERIES[5])])) as string[];
    const url =
      'https://www.bankofengland.co.uk/boeapps/iadb/fromshowcolumns.asp?csv.x=yes' +
      `&Datefrom=${sixMonthsAgo()}&Dateto=now&SeriesCodes=${codes.join(',')}&CSVF=TN&UsingCodes=Y&VPD=Y&VFD=N`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Homeverb/1.0; +https://homeverb.co.uk)', Accept: 'text/csv,*/*' },
      signal: AbortSignal.timeout(5000),
      next: { revalidate: DAY },
    });
    if (!res.ok) return FALLBACK_BOE;
    const { values, asOf } = parseBoeCsv(await res.text());
    const out: BoeRates = { asOfDate: '', live: true, rates: { 2: { ...FALLBACK_BOE.rates[2] }, 5: { ...FALLBACK_BOE.rates[5] } }, approx: { 2: [], 5: [] } };
    let got = 0;
    let latest = '';
    for (const y of [2, 5] as FixedYears[]) {
      for (const ltv of LTV_BANDS) {
        const code = SERIES[y][ltv];
        if (code && values[code] != null) {
          out.rates[y][ltv] = values[code];
          got++;
          if (!latest || asOf[code] > latest) latest = asOf[code];
        } else if (!code) {
          // no published series for this band: use the next band up if we have it
          const up = LTV_BANDS.find((b) => b > ltv && SERIES[y][b] && values[SERIES[y][b]!] != null);
          if (up) { out.rates[y][ltv] = values[SERIES[y][up]!]; out.approx[y].push(ltv); }
        }
      }
    }
    if (got < 6) return FALLBACK_BOE;
    out.asOfDate = monthLabel(latest) || FALLBACK_BOE.asOfDate;
    return out;
  } catch {
    return FALLBACK_BOE;
  }
}

/* ------------------------- Mortgage Explained criteria ------------------------ */

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

function parseMaxLtv(text: string): number | null {
  const m = /^up to\s+(\d{2,3})\s*%/i.exec(text.trim());
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 50 && n <= 100 ? n : null;
}

const FALLBACK_CRITERIA: LenderCriteria = { scenarios: [], checked: null, live: false };

export async function getLenderCriteria(): Promise<LenderCriteria> {
  try {
    const res = await fetch('https://mortgageexplained.co.uk/api/lender-criteria.json', {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: DAY },
    });
    if (!res.ok) return FALLBACK_CRITERIA;
    const json: any = await res.json();
    const rows: any[] = Array.isArray(json) ? json : Array.isArray(json?.rows) ? json.rows : Array.isArray(json?.scenarios) ? json.scenarios : [];
    const scenarios: LenderScenario[] = rows
      .filter((r) => r && typeof (r.scenario ?? r.title) === 'string')
      .map((r) => {
        const title = String(r.scenario ?? r.title);
        const maxText = String(r.maxLtv ?? '');
        const docs = Array.isArray(r.documents) ? r.documents.map(String) : String(r.evidence ?? '').split(/,\s*or\s+|\s+plus\s+|;\s*/i).map((s: string) => s.trim()).filter(Boolean);
        return {
          id: String(r.id ?? slug(title)),
          title,
          group: String(r.group ?? ''),
          acceptedBy: String(r.acceptedBy ?? ''),
          sample: String(r.lenderEvidence?.sample ?? ''),
          maxLtv: parseMaxLtv(maxText),
          maxLtvText: maxText,
          documents: docs.slice(0, 8),
          notes: String(r.notes ?? ''),
          href: r.href ? `https://mortgageexplained.co.uk${r.href}` : null,
        };
      });
    if (scenarios.length < 5) return FALLBACK_CRITERIA;
    return { scenarios, checked: typeof json?.lastUpdated === 'string' ? json.lastUpdated : null, live: true };
  } catch {
    return FALLBACK_CRITERIA;
  }
}

export async function loadMortgageData() {
  const [boeRates, lenderCriteria] = await Promise.all([getBoeRates(), getLenderCriteria()]);
  return { boeRates, lenderCriteria };
}
