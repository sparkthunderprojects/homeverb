export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { CopyField } from '@/components/dashboard/copy-field';

export default async function MarketingPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: agent }, { data: props }, { data: traffic }] = await Promise.all([
    supabase.from('agents').select('name, slug, status').eq('id', au.agent_id).maybeSingle(),
    supabase.from('properties').select('id, address_line_1, town, price, listing_type').eq('agency_id', au.agent_id).in('status', ['available', 'under_offer']).order('created_at', { ascending: false }).limit(10),
    supabase.rpc('agent_profile_stats', { p_days: 30 }),
  ]);
  const t = new Map<string, number>(((traffic as any[]) || []).map((r) => [r.kind, Number(r.n)]));
  const base = 'https://homeverb.co.uk';
  const page = agent?.slug ? `${base}/estate-agents/${agent.slug}` : null;
  const sig = page ? `<a href="${page}">Find ${agent?.name} on Homeverb</a>` : '';
  const card = 'border-t pt-5 ag-rule';
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="ag-display text-4xl font-semibold text-slate-900">Marketing</h1>
          <p className="text-sm text-slate-500">Links and tools to send buyers and sellers to your Homeverb pages.</p>
        </div>
        <section className={card}>
          <h2 className="mb-1 ag-display text-xl font-semibold text-slate-900">How your page is doing</h2>
          <p className="mb-3 text-xs text-slate-500">Last 30 days. Counted when someone opens your page or taps a button on it.</p>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {([['view', 'page views'], ['call', 'taps on call'], ['email', 'taps on email'], ['website', 'visits to your website'], ['valuation_start', 'taps on valuation']] as const).map(([k, l]) => (
              <div key={k} className="flex flex-col-reverse"><dt className="text-sm text-slate-500">{l}</dt><dd className="ag-display text-3xl font-semibold text-slate-900">{t.get(k) || 0}</dd></div>
            ))}
          </dl>
        </section>
        <section className={card}>
          <h2 className="mb-1 ag-display text-xl font-semibold text-slate-900">Your public agency page</h2>
          <p className="mb-3 text-xs text-slate-500">Shows your listings, team and a valuation request form. Put it in your email signature and social profiles.</p>
          {page ? <CopyField value={page} /> : <p className="text-sm text-slate-500">Available once your agency is approved.</p>}
          {agent?.status && agent.status !== 'approved' && <p className="mt-2 text-xs text-amber-700">Your agency is not approved yet, so this page is not public.</p>}
        </section>
        <section className={card}>
          <h2 className="mb-1 ag-display text-xl font-semibold text-slate-900">Share a listing</h2>
          <p className="mb-3 text-xs text-slate-500">Direct links to your live properties, ready for social posts and newsletters.</p>
          {(props || []).length === 0 ? <p className="text-sm text-slate-500">No live listings yet. <Link href="/dashboard/listings/new" className="font-semibold text-teal-700 hover:underline">Add one</Link>.</p> : (
            <ul className="space-y-3">
              {(props as any[]).map((p) => (
                <li key={p.id}>
                  <p className="mb-1 text-sm font-medium text-slate-800">{[p.address_line_1, p.town].filter(Boolean).join(', ')}</p>
                  <CopyField value={`${base}/properties/${p.id}`} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={card}>
          <h2 className="mb-1 ag-display text-xl font-semibold text-slate-900">Window poster</h2>
          <p className="mb-3 text-sm text-slate-600">An A4 poster with a QR code to your page. Stick it in the window so people walking past can see everything you have.</p>
          <Link href="/dashboard/marketing/poster" className="ag-btn inline-block px-4 py-2.5 text-sm">Open the poster</Link>
        </section>
        <section className={card}>
          <h2 className="mb-1 ag-display text-xl font-semibold text-slate-900">Email signature link</h2>
          <p className="mb-3 text-xs text-slate-500">Paste this HTML into your email signature settings.</p>
          {sig ? <CopyField value={sig} /> : <p className="text-sm text-slate-500">Available once your agency is approved.</p>}
        </section>
        <section className={card}>
          <h2 className="mb-1 ag-display text-xl font-semibold text-slate-900">Show your listings on your own website</h2>
          <p className="text-sm text-slate-600">Connect your system or website with a property feed from <Link href="/dashboard/feeds" className="font-semibold text-teal-700 hover:underline">Property feed</Link>.</p>
        </section>
      </main>
    </div>
  );
}
