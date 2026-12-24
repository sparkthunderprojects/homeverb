// Reed jobs (reed.co.uk Jobseeker API). The key lives in REED_API_KEY on the server only.
// Nothing is stored: results are fetched on request, cached briefly, and every job links back to reed.co.uk.

export type ReedJob = {
  id: number;
  title: string;
  employer: string;
  location: string;
  min: number | null;
  max: number | null;
  currency: string;
  posted: string; // dd/mm/yyyy as Reed sends it
  url: string;
};

export type ReedQuery = {
  keywords?: string;
  location: string;
  distance?: number;
  fullTime?: boolean;
  partTime?: boolean;
  permanent?: boolean;
  contract?: boolean;
  temp?: boolean;
  minSalary?: number;
  take?: number;
  skip?: number;
};

export const reedEnabled = () => !!process.env.REED_API_KEY;

export async function searchReed(q: ReedQuery): Promise<{ jobs: ReedJob[]; total: number } | null> {
  const key = process.env.REED_API_KEY;
  if (!key || !q.location.trim()) return null;
  const p = new URLSearchParams();
  if (q.keywords?.trim()) p.set('keywords', q.keywords.trim().slice(0, 80));
  p.set('locationName', q.location.trim().slice(0, 80));
  p.set('distanceFromLocation', String(Math.min(Math.max(q.distance ?? 10, 1), 50)));
  (['fullTime', 'partTime', 'permanent', 'contract', 'temp'] as const).forEach((k) => q[k] && p.set(k, 'true'));
  if (q.minSalary && q.minSalary > 0) p.set('minimumSalary', String(Math.floor(q.minSalary)));
  p.set('resultsToTake', String(Math.min(q.take ?? 10, 100)));
  if (q.skip) p.set('resultsToSkip', String(q.skip));
  try {
    const r = await fetch(`https://www.reed.co.uk/api/1.0/search?${p}`, {
      headers: { Authorization: `Basic ${btoa(`${key}:`)}`, Accept: 'application/json' },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    } as RequestInit);
    if (!r.ok) return null;
    const j: any = await r.json();
    const jobs: ReedJob[] = (j.results || []).map((x: any) => ({
      id: Number(x.jobId),
      title: String(x.jobTitle || '').slice(0, 140),
      employer: String(x.employerName || ''),
      location: String(x.locationName || ''),
      min: x.minimumSalary ?? null,
      max: x.maximumSalary ?? null,
      currency: x.currency || 'GBP',
      posted: String(x.date || ''),
      // always send people to the job on reed.co.uk, never to a URL taken from the response
      url: `https://www.reed.co.uk/jobs/${encodeURIComponent(String(x.jobTitle || 'job').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'job')}/${Number(x.jobId)}`,
    }));
    return { jobs, total: Number(j.totalResults) || jobs.length };
  } catch {
    return null;
  }
}

export function salaryText(j: Pick<ReedJob, 'min' | 'max'>) {
  const f = (n: number) => (n >= 1000 ? `£${Math.round(n).toLocaleString('en-GB')}` : `£${n}`);
  if (j.min && j.max && j.min !== j.max) return `${f(j.min)} to ${f(j.max)}`;
  const v = j.max || j.min;
  return v ? f(v) : null;
}

/** Plain-English facts about a batch of jobs. Only annual salaries (£10k to £500k) count towards the typical figure. */
export function summarise(jobs: ReedJob[]) {
  const pays = jobs
    .map((j) => (j.min && j.max ? (j.min + j.max) / 2 : j.max || j.min))
    .filter((n): n is number => typeof n === 'number' && n >= 10000 && n <= 500000)
    .sort((a, b) => a - b);
  const median = pays.length >= 8 ? Math.round(pays[Math.floor(pays.length / 2)] / 500) * 500 : null;
  const counts = new Map<string, number>();
  jobs.forEach((j) => j.employer && counts.set(j.employer, (counts.get(j.employer) || 0) + 1));
  const employers = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4).filter(([, n]) => n >= 2);
  return { median, withPay: pays.length, sample: jobs.length, employers };
}

export type ReedJobDetail = { description: string; type: string; expires: string; salary: string | null; applications: number | null };

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', pound: '£', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', bull: '•', hellip: '…' };
/** Reed descriptions are HTML. Turn them into plain paragraphs so nothing from Reed is ever rendered as markup. */
export function htmlToText(html: string): string {
  return String(html || '')
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*li[^>]*>/gi, '\n• ')
    .replace(/<\s*(br|\/p|\/div|\/h[1-6]|\/ul|\/ol|\/tr)\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function getReedJob(id: number): Promise<ReedJobDetail | null> {
  const key = process.env.REED_API_KEY;
  if (!key || !Number.isInteger(id) || id <= 0) return null;
  try {
    const r = await fetch(`https://www.reed.co.uk/api/1.0/jobs/${id}`, {
      headers: { Authorization: `Basic ${btoa(`${key}:`)}`, Accept: 'application/json' },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    } as RequestInit);
    if (!r.ok) return null;
    const x: any = await r.json();
    if (!x || !x.jobDescription) return null;
    const mn = x.minimumSalary ?? null;
    const mx = x.maximumSalary ?? null;
    const per = String(x.salaryType || '').toLowerCase();
    const f = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`;
    const salary = mn || mx ? `${mn && mx && mn !== mx ? `${f(mn)} to ${f(mx)}` : f(mx || mn)}${per ? ` per ${per.replace(/^per\s*/, '')}` : ''}` : null;
    return {
      description: htmlToText(x.jobDescription).slice(0, 12000),
      type: [x.jobType, x.contractType].filter(Boolean).join(', '),
      expires: String(x.expirationDate || ''),
      salary,
      applications: typeof x.applicationCount === 'number' ? x.applicationCount : null,
    };
  } catch {
    return null;
  }
}
