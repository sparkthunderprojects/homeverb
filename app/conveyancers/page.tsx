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
  const q = (searchParams.q || '').replace(/[^A-Za-z0-9 '&.-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  const svc = searchParams.service && CONVEYANCER_SERVICES[searchParams.service] ? searchParams.service : '';
  const PAGE = 60;
  let rows: Conveyancer[] = [];
  let total = 0;
  if (q || svc) {
    let query = createPublicClient().from('conveyancers_public').select('*', { count: 'exact' });
    if (svc) query = query.contains('services', [svc]);
    if (q) query = query.or(`name.ilike.%${q}%,town.ilike.%${q}%,postcode.ilike.${q}%`);
    const res = await query.order('name').limit(PAGE);
    rows = (res.data as Conveyancer[]) || [];
    total = res.count ?? rows.length;
  }
  const searched = Boolean(q || svc);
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
        {!searched ? (
          <div className="mt-6 border border-slate-200 bg-white p-6 text-sm text-slate-600" style={{ borderRadius: 3 }}>
            <p>Search by firm name, town or postcode (for example &quot;LS6&quot; or &quot;Newbury&quot;).</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="mt-6 border border-slate-200 bg-white p-6 text-sm text-slate-600" style={{ borderRadius: 3 }}>
            <p>No firms match that search.</p>
          </div>
        ) : (
          <>
          <p className="mt-6 text-sm text-slate-600">{total > rows.length ? `Showing ${rows.length} of ${total} firms, in name order. Narrow your search to see others.` : `${total} ${total === 1 ? 'firm' : 'firms'}, in name order.`}</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {rows.map((c) => (
              <li key={c.id}>
                <Link href={`/conveyancers/${c.slug}`} className="card-3d block h-full border border-slate-200 bg-white p-4 hover:border-teal-600" style={{ borderRadius: 3 }}>
                  <p className="font-semibold text-slate-900">{c.name}</p>
                  <p className="text-sm text-slate-500">{[c.town, c.postcode].filter(Boolean).join(', ')}</p>
                  {c.services.length > 0 && <p className="mt-1.5 text-xs text-slate-600">{c.services.map((s) => CONVEYANCER_SERVICES[s]).join(', ')}</p>}
                </Link>
              </li>
            ))}
          </ul>
          </>
        )}
        <p className="mt-8 text-sm text-slate-600">Run a conveyancing firm? <Link href="/conveyancers/join" className="font-semibold text-teal-700 hover:underline">Add your firm</Link>.</p>
      </main>
      <PublicFooter />
    </div>
  );
}
