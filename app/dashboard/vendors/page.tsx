export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';

export const metadata = { title: 'Sellers and landlords', robots: { index: false } };

export default async function VendorsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: props }, { data: stats }, { data: ups }] = await Promise.all([
    supabase.from('properties').select('id, address_line_1, town, postcode, listing_type, status').eq('agency_id', au.agent_id).in('status', ['available', 'under_offer']).order('created_at', { ascending: false }).limit(300),
    supabase.rpc('agent_listing_stats'),
    supabase.from('vendor_updates').select('property_id, created_at').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(1000),
  ]);
  const st = new Map(((stats as any[]) || []).map((r) => [r.property_id, r]));
  const last = new Map<string, string>();
  for (const u of (ups as any[]) || []) if (!last.has(u.property_id)) last.set(u.property_id, u.created_at);
  const rows = (props || []) as any[];
  const days = (iso?: string) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : null);
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Sellers and landlords</h1>
        <p className="mt-1 mb-6 max-w-2xl text-sm text-slate-600">Every live listing with its private seller link. Open one to copy the link, write a note the seller will see, or print the report. Homeverb sends nothing to sellers: you pass on the link yourself.</p>
        {rows.length === 0 ? <p className="text-sm text-slate-500">No live listings yet.</p> : (
          <ul>{rows.map((p) => {
            const s = st.get(p.id); const d = days(last.get(p.id));
            return (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-t py-3 text-sm ag-rule">
                <div><p className="font-semibold text-slate-900">{[p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ')}</p><p className="text-xs text-slate-500">{p.listing_type === 'rent' ? 'Landlord' : 'Seller'} · {Number(s?.views_30d || 0)} views and {Number(s?.enquiries_30d || 0)} enquiries in 30 days · {d == null ? 'No note written yet' : d === 0 ? 'Note written today' : `Last note ${d} day${d === 1 ? '' : 's'} ago`}</p></div>
                <Link href={`/dashboard/listings/${p.id}/report`} className="ag-btn px-3 py-1.5 text-xs">Open seller page</Link>
              </li>);
          })}</ul>
        )}
      </main>
    </div>
  );
}
