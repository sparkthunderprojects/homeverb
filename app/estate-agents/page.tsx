export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { AgencyCard } from '@/components/agents/agency-card';
import { AGENCY_COLS, agencySearchFilter, safeTerm, type Agency } from '@/lib/agency-utils';

export const metadata: Metadata = {
  title: 'Find an estate agent | Homeverb',
  description: 'Search UK estate agents by name, town or postcode. Agents can claim their branch and list properties on Homeverb.',
};

const PAGE = 24;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export default async function EstateAgentsPage({ searchParams }: { searchParams: { [k: string]: string | string[] | undefined } }) {
  const q = safeTerm(one(searchParams.q));
  const city = safeTerm(one(searchParams.city));
  const page = Math.max(1, Number(one(searchParams.page)) || 1);
  const supabase = await createSupabaseServerClient();

  let query = supabase.from('agency_directory_public').select(AGENCY_COLS, { count: 'exact' });
  const f = agencySearchFilter(q);
  if (f) query = query.or(f);
  if (city) query = query.ilike('city', city);
  const { data, count } = await query.order('claimed', { ascending: false }).order('name').range((page - 1) * PAGE, page * PAGE - 1);
  const agencies = (data || []) as unknown as Agency[];

  const { data: cityRows } = await supabase.from('agency_directory_public').select('city').not('city', 'is', null).limit(2000);
  const tally = new Map<string, number>();
  (cityRows || []).forEach((r: any) => tally.set(r.city, (tally.get(r.city) || 0) + 1));
  const topCities = Array.from(tally.entries()).sort((a, b) => b[1] - a[1]).slice(0, 14);

  const total = count ?? agencies.length;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (p: number) => `/estate-agents?${new URLSearchParams({ ...(q ? { q } : {}), ...(city ? { city } : {}), page: String(p) }).toString()}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <section className="bg-[#124E50] px-4 py-10 text-white">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Find an estate agent</h1>
          <p className="mt-2 text-teal-100">Search by agency name, town or postcode.</p>
          <form action="/estate-agents" className="mx-auto mt-5 flex max-w-2xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-lg sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input name="q" defaultValue={q} placeholder="e.g. Hawksbys, Leeds or LS25" className="w-full rounded-xl py-3 pl-11 pr-3 text-slate-900 outline-none placeholder:text-slate-400" />
            </div>
            <button className="rounded-xl bg-teal-600 px-6 py-3 font-semibold text-white hover:bg-teal-700">Search agents</button>
          </form>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {topCities.map(([c]) => (
            <Link key={c} href={`/estate-agents?city=${encodeURIComponent(c)}`} className={`rounded-full border px-3 py-1 text-sm ${city.toLowerCase() === c.toLowerCase() ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400'}`}>{c}</Link>
          ))}
          {(q || city) && <Link href="/estate-agents" className="text-sm font-medium text-teal-700 hover:underline">Clear</Link>}
        </div>
        <p className="mb-4 text-sm text-slate-600"><span className="font-semibold text-slate-900">{total.toLocaleString()}</span> estate agents{q ? ` matching “${q}”` : ''}{city ? ` in ${city}` : ''}</p>

        {agencies.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-medium text-slate-900">No agents found</p>
            <p className="mt-1 text-sm text-slate-500">Are you an agent? <Link href="/dashboard/signup" className="font-semibold text-teal-700 hover:underline">Add your agency</Link>.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{agencies.map((a) => <AgencyCard key={a.id} a={a} />)}</div>
        )}

        {pages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3 text-sm">
            {page > 1 && <Link href={href(page - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-medium">Previous</Link>}
            <span className="text-slate-500">Page {page} of {pages}</span>
            {page < pages && <Link href={href(page + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-medium">Next</Link>}
          </div>
        )}

        <div className="mt-10 rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
          <h2 className="text-lg font-bold text-slate-900">Are you an estate agent?</h2>
          <p className="mx-auto mt-1 max-w-xl text-sm text-slate-600">Find your agency here and claim it, or add it if it isn&apos;t listed. Then list your properties on Homeverb.</p>
          <Link href="/dashboard/signup" className="mt-4 inline-block rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90">Claim or add your agency</Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
