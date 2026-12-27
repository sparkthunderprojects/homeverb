export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';
import { RISK_WARNING } from '@/lib/broker-constants';

export const metadata: Metadata = {
  title: 'Find a mortgage broker | Homeverb',
  description: 'Mortgage brokers and advisers on Homeverb. Every firm is checked against the FCA Register. You choose who to contact, and your details go to that firm only.',
  alternates: { canonical: `${SITE_URL}/mortgage-brokers` },
};

export default async function BrokerDirectory({ searchParams }: { searchParams: { q?: string } }) {
  const supabase = createPublicClient();
  const { data } = await supabase.from('brokers').select('id,name,slug,city,areas,whole_of_market,logo_url,description,firm_type')
    .eq('status', 'approved').in('listing_status', ['active', 'comped', 'past_due']).order('name').limit(200);
  const q = (searchParams.q || '').toLowerCase().trim();
  const rows = ((data as any[]) || []).filter((b) => !q || `${b.name} ${b.city || ''} ${(b.areas || []).join(' ')}`.toLowerCase().includes(q));
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Mortgage brokers</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Every firm here has been checked against the FCA Register. You pick who to speak to, and your details go to that firm only. Homeverb is not a broker and does not recommend one over another.</p>
        <form className="mt-5 flex gap-2" action="/mortgage-brokers">
          <input name="q" defaultValue={searchParams.q || ''} placeholder="Search by name or area" className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white">Search</button>
        </form>
        {rows.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            <p>No brokers are listed here yet. We only list FCA-authorised firms once they have joined and been approved.</p>
            <p className="mt-2">Are you a broker? <Link href="/broker/signup" className="font-semibold text-teal-700 hover:underline">Join Homeverb</Link>.</p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {rows.map((b) => (
              <li key={b.id}>
                <Link href={`/brokers/${b.slug}`} className="card-3d block h-full rounded-xl border border-slate-200 bg-white p-5 hover:border-teal-500">
                  <p className="text-lg font-semibold text-slate-900">{b.name}</p>
                  <p className="text-sm text-slate-500">{[b.city, b.whole_of_market ? 'Whole of market' : null].filter(Boolean).join(' · ')}</p>
                  {b.description && <p className="mt-2 line-clamp-3 text-sm text-slate-600">{b.description}</p>}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-8 text-xs text-slate-500">{RISK_WARNING}</p>
      </main>
      <PublicFooter />
    </div>
  );
}
