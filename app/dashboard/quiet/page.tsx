export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';

export const metadata = { title: 'Quiet listings', robots: { index: false } };
const DAYS = 14, MIN_PHOTOS = 6, MIN_DESC = 200;

export default async function QuietPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const since = new Date(Date.now() - DAYS * 86400000).toISOString();
  const [{ data: ps }, { data: enq }, { data: vws }] = await Promise.all([
    supabase.from('properties').select('id, title, town, created_at, market, floorplan_url, epc_rating, description, price, property_images(id)').eq('agency_id', au.agent_id).eq('status', 'available').lt('created_at', since).limit(500),
    supabase.from('enquiries').select('property_id, created_at').eq('agency_id', au.agent_id).gte('created_at', since).limit(2000),
    supabase.from('viewings').select('property_id').eq('agency_id', au.agent_id).gte('created_at', since).limit(2000),
  ]);
  const busy = new Set([...(enq || []), ...(vws || [])].map((r: any) => r.property_id));
  const lastEnq = new Map<string, string>();
  const rows = ((ps as any[]) || []).filter((p) => !busy.has(p.id)).map((p) => {
    const photos = (p.property_images || []).length, desc = (p.description || '').trim().length, res = p.market === 'residential';
    const levers = [photos < MIN_PHOTOS && `${photos} photos`, res && !p.floorplan_url && 'No floorplan', res && !p.epc_rating && 'No EPC', desc < MIN_DESC && 'Short description'].filter(Boolean) as string[];
    return { p, days: Math.floor((Date.now() - new Date(p.created_at).getTime()) / 86400000), levers };
  }).sort((a, b) => b.days - a.days);
  void lastEnq;
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Quiet listings</h1>
        <p className="mt-1 mb-5 max-w-2xl text-sm text-slate-600">Live homes that have been on for over {DAYS} days with no enquiry and no viewing booked in the last {DAYS} days. Only your own homes, only visible to you. Nothing is compared with other agencies.</p>
        {rows.length === 0 ? <p className="text-sm text-slate-500">No quiet listings. Every live home older than {DAYS} days has had an enquiry or a viewing.</p> : (
          <div className="overflow-x-auto border border-slate-200 bg-white" style={{ borderRadius: 3 }}>
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500"><tr><th className="px-4 py-2 font-medium">Home</th><th className="px-4 py-2 font-medium">Days live</th><th className="px-4 py-2 font-medium">Worth checking</th><th></th></tr></thead>
              <tbody>{rows.map(({ p, days, levers }) => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="px-4 py-3"><Link href={`/dashboard/listings/${p.id}`} className="font-medium text-slate-900 hover:underline">{p.title || 'Untitled'}</Link><span className="block text-xs text-slate-500">{p.town}</span></td>
                  <td className="px-4 py-3">{days}</td>
                  <td className="px-4 py-3 text-amber-700">{levers.length ? levers.join(', ') : <span className="text-slate-500">Listing looks complete</span>}</td>
                  <td className="px-4 py-3 text-right"><Link href={`/dashboard/listings/${p.id}/edit`} className="font-semibold text-teal-700 hover:underline">Edit</Link></td>
                </tr>))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">Days live counts from when the home was added to Homeverb. The checks are the same as on Listing checks.</p>
      </main>
    </div>
  );
}
