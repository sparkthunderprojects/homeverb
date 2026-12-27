export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';

export const metadata = { title: 'Listing checks', robots: { index: false } };
const MIN_PHOTOS = 6, MIN_DESC = 200;

export default async function ListingChecksPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data } = await supabase.from('properties').select('id, title, town, postcode, market, floorplan_url, epc_rating, description, property_images(id)').eq('agency_id', au.agent_id).eq('status', 'available').order('created_at', { ascending: false }).limit(500);
  const rows = ((data as any[]) || []).map((p) => {
    const photos = (p.property_images || []).length, desc = (p.description || '').trim().length;
    const res = p.market === 'residential';
    const issues = [photos < MIN_PHOTOS, res && !p.floorplan_url, res && !p.epc_rating, desc < MIN_DESC].filter(Boolean).length;
    return { p, photos, desc, res, issues };
  }).sort((a, b) => b.issues - a.issues);
  const needAttention = rows.filter((r) => r.issues > 0).length;
  const ok = (good: boolean, yes: string, no: string) => <td className={`px-4 py-3 font-semibold ${good ? 'text-teal-800' : 'text-amber-700'}`}>{good ? yes : no}</td>;
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Listing checks</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">A to-do list for your live homes. Homes with plenty of photos, a floorplan, an EPC rating and a full description are easier for buyers to judge. Click a home to fix it.</p>
        {rows.length === 0 ? <p className="mt-6 text-sm text-slate-500">No live listings yet.</p> : (
          <>
            <p className="mt-4 text-sm text-slate-700">{needAttention === 0 ? 'Everything looks complete.' : `${needAttention} of ${rows.length} live ${rows.length === 1 ? 'home needs' : 'homes need'} something.`}</p>
            <div className="mt-3 overflow-x-auto border border-slate-200 bg-white" style={{ borderRadius: 3 }}>
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-slate-500"><tr><th className="px-4 py-2 font-semibold">Home</th><th className="px-4 py-2 font-semibold">Photos</th><th className="px-4 py-2 font-semibold">Floorplan</th><th className="px-4 py-2 font-semibold">EPC</th><th className="px-4 py-2 font-semibold">Description</th></tr></thead>
                <tbody>
                  {rows.map(({ p, photos, desc, res }) => (
                    <tr key={p.id} className="border-t border-slate-100">
                      <td className="px-4 py-3"><Link href={`/dashboard/listings/${p.id}/edit`} className="font-medium text-slate-900 hover:underline">{p.title || 'Untitled'}</Link><span className="block text-xs text-slate-500">{[p.town, p.postcode].filter(Boolean).join(' ')}</span></td>
                      {ok(photos >= MIN_PHOTOS, String(photos), `${photos} (add ${MIN_PHOTOS - photos} more)`)}
                      {res ? ok(!!p.floorplan_url, 'Yes', 'Missing') : <td className="px-4 py-3 text-slate-400">Not needed</td>}
                      {res ? ok(!!p.epc_rating, p.epc_rating, 'Missing') : <td className="px-4 py-3 text-slate-400">Not needed</td>}
                      {ok(desc >= MIN_DESC, 'OK', desc === 0 ? 'Missing' : 'Short')}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-slate-500">Checks: at least {MIN_PHOTOS} photos, a floorplan and EPC rating on residential homes, and a description of {MIN_DESC}+ characters. Only your team sees this.</p>
          </>
        )}
      </main>
    </div>
  );
}
