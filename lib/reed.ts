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
