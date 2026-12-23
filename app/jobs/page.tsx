export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { searchReed, salaryText, reedEnabled } from '@/lib/reed';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Jobs near a new home | Homeverb',
  description: 'Moving for work, or moving and need work? Search current jobs near any town or postcode, powered by Reed, before you choose where to live.',
  alternates: { canonical: `${SITE_URL}/jobs` },
};

type SP = { [k: string]: string | string[] | undefined };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export default async function JobsPage({ searchParams }: { searchParams: SP }) {
  const location = one(searchParams.location).slice(0, 80);
  const keywords = one(searchParams.keywords).slice(0, 80);
  const distance = Math.min(Math.max(parseInt(one(searchParams.distance)) || 10, 1), 30);
  const type = one(searchParams.type);
  const page = Math.max(parseInt(one(searchParams.page)) || 1, 1);
  const take = 20;
  const res = location
    ? await searchReed({ keywords, location, distance, fullTime: type === 'full', partTime: type === 'part', contract: type === 'contract', take, skip: (page - 1) * take })
    : null;
  const q = (extra: Record<string, string>) => {
    const p = new URLSearchParams({ location, ...(keywords && { keywords }), distance: String(distance), ...(type && { type }), ...extra });
    return `/jobs?${p}`;
  };
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Jobs near your next home</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Check what work is on offer around any town or postcode before you commit to moving there.</p>
        <form action="/jobs" className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-6">
          <label className="sm:col-span-2 text-xs font-semibold text-slate-600">Town or postcode
            <input name="location" defaultValue={location} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" placeholder="e.g. Leeds or SL1" />
          </label>
          <label className="sm:col-span-2 text-xs font-semibold text-slate-600">Job or skill (optional)
            <input name="keywords" defaultValue={keywords} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" placeholder="e.g. electrician" />
          </label>
          <label className="text-xs font-semibold text-slate-600">Distance
            <select name="distance" defaultValue={String(distance)} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-sm font-normal">
              {[5, 10, 15, 20, 30].map((d) => <option key={d} value={d}>{d} miles</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600">Type
            <select name="type" defaultValue={type} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-sm font-normal">
              <option value="">Any</option><option value="full">Full time</option><option value="part">Part time</option><option value="contract">Contract</option>
            </select>
          </label>
          <button className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white sm:col-span-6 sm:justify-self-start">Search jobs</button>
        </form>

        {!reedEnabled() && location && <p className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-600">Job search is not switched on yet.</p>}
        {reedEnabled() && location && !res && <p className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-600">Jobs could not be loaded just now. Try again in a minute.</p>}
        {res && !res.jobs.length && <p className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-600">No jobs found. Try a wider distance or fewer words.</p>}
        {res && res.jobs.length > 0 && (
          <>
            <p className="mt-6 text-sm text-slate-600">{res.total.toLocaleString('en-GB')} jobs within {distance} miles of {location}</p>
            <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {res.jobs.map((j) => {
                const pay = salaryText(j);
                return (
                  <li key={j.id} className="p-4">
                    <a href={j.url} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-slate-900 hover:underline">{j.title}</a>
                    <p className="mt-0.5 text-sm text-slate-600">{j.employer}{j.location ? ` · ${j.location}` : ''}{pay ? ` · ${pay}` : ''}{j.posted ? ` · posted ${j.posted}` : ''}</p>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex items-center justify-between text-sm">
              {page > 1 ? <a className="font-semibold text-teal-800 hover:underline" href={q({ page: String(page - 1) })}>Previous</a> : <span />}
              {page * take < res.total && <a className="font-semibold text-teal-800 hover:underline" href={q({ page: String(page + 1) })}>Next</a>}
            </div>
            <p className="mt-4 text-xs text-slate-500">Job listings from Reed. Details and applications are on reed.co.uk.</p>
          </>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
