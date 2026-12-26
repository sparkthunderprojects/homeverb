export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';
import { CONVEYANCER_NOTE, CONVEYANCER_SERVICES, type Conveyancer } from '@/lib/conveyancers';

export const metadata: Metadata = {
  title: 'Find a conveyancer | Homeverb',
  description: 'Conveyancing solicitors and licensed conveyancers listed on Homeverb. Contact a firm directly. Homeverb does not recommend or rank firms.',
  alternates: { canonical: `${SITE_URL}/conveyancers` },
};

export default async function Conveyancers({ searchParams }: { searchParams: { q?: string; service?: string } }) {
  const { data } = await createPublicClient().from('conveyancers_public').select('*').order('name').limit(1000);
  const q = (searchParams.q || '').toLowerCase().trim();
  const svc = searchParams.service && CONVEYANCER_SERVICES[searchParams.service] ? searchParams.service : '';
  const rows = ((data as Conveyancer[]) || []).filter((c) => (!svc || c.services.includes(svc)) && (!q || `${c.name} ${c.town || ''} ${c.postcode || ''} ${c.areas.join(' ')}`.toLowerCase().includes(q)));
  const input = 'border border-slate-300 bg-white px-3 py-2 text-sm';
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Conveyancers</h1>
        <p className="mt-2 max-w-2xl text-slate-600">{CONVEYANCER_NOTE}</p>
        <form className="mt-5 flex flex-wrap gap-2" action="/conveyancers">
          <input name="q" defaultValue={searchParams.q || ''} placeholder="Name, town or postcode" className={`${input} w-full max-w-xs`} style={{ borderRadius: 3 }} />
          <select name="service" defaultValue={svc} className={input} style={{ borderRadius: 3 }} aria-label="Service">
            <option value="">Any service</option>
            {Object.entries(CONVEYANCER_SERVICES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button className="bg-[#124E50] px-4 py-2 text-sm font-semibold text-white" style={{ borderRadius: 3 }}>Search</button>
        </form>
        {rows.length === 0 ? (
          <div className="mt-6 border border-slate-200 bg-white p-6 text-sm text-slate-600" style={{ borderRadius: 3 }}>
            <p>{(data || []).length ? 'No firms match that search.' : 'No firms are listed yet.'}</p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {rows.map((c) => (
              <li key={c.id}>
                <Link href={`/conveyancers/${c.slug}`} className="block h-full border border-slate-200 bg-white p-4 hover:border-teal-600" style={{ borderRadius: 3 }}>
                  <p className="font-semibold text-slate-900">{c.name}</p>
                  <p className="text-sm text-slate-500">{[c.town, c.postcode].filter(Boolean).join(', ')}</p>
                  {c.services.length > 0 && <p className="mt-1.5 text-xs text-slate-600">{c.services.map((s) => CONVEYANCER_SERVICES[s]).join(', ')}</p>}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-8 text-sm text-slate-600">Run a conveyancing firm? <Link href="/conveyancers/join" className="font-semibold text-teal-700 hover:underline">Add your firm</Link>.</p>
      </main>
      <PublicFooter />
    </div>
  );
}
