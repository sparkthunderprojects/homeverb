export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { PatchMap, type PatchPin } from '@/components/agents/patch-map';
import { lookupManyWithFallback, splitPostcode } from '@/lib/postcodes';
import { gbpShort } from '@/lib/sold-utils';

export const metadata = { title: 'Patch map', robots: { index: false } };

export default async function PatchMapPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: props }, { data: statRows }] = await Promise.all([
    supabase.from('properties').select('id, listing_type, status, price, display_price, address_line_1, town, postcode, bedrooms, latitude, longitude, branches(name), property_images(url, position)').eq('agency_id', au.agent_id).in('status', ['available', 'under_offer', 'sstc', 'let_agreed']).limit(1000),
    supabase.rpc('agent_listing_stats'),
  ]);
  const stats = new Map<string, any>(((statRows as any[]) || []).map((r) => [r.property_id, r]));
  const rows = (props || []) as any[];
  const need = rows.filter((p) => (p.latitude == null || p.longitude == null) && p.postcode).map((p) => p.postcode as string);
  const found = need.length ? await lookupManyWithFallback(need) : new Map();
  const pins: PatchPin[] = [];
  let missing = 0;
  for (const p of rows) {
    let lat = p.latitude, lng = p.longitude, approx = false;
    if (lat == null || lng == null) {
      const s = p.postcode ? splitPostcode(p.postcode) : null;
      const f = s ? found.get(s.out + s.inn) : null;
      if (f) { lat = f.lat; lng = f.lng; approx = true; } else { missing++; continue; }
    }
    const st = stats.get(p.id) || {};
    const img = ((p.property_images || []) as any[]).sort((a, b) => a.position - b.position)[0]?.url || null;
    const price = p.price ?? null;
    const letting = p.listing_type === 'rent';
    pins.push({
      id: p.id, lat, lng, approx, status: p.status, listing: p.listing_type, price,
      priceLabel: price ? (letting ? `£${Math.round(price).toLocaleString('en-GB')} pcm` : gbpShort(price)) : 'POA',
      address: [p.address_line_1, p.town].filter(Boolean).join(', ') || p.postcode || 'Listing',
      beds: p.bedrooms ?? null, branch: p.branches?.name || '', image: img,
      views: st.views_30d || 0, saves: st.saves_30d || 0, enquiries: st.enquiries_30d || 0,
    });
  }
  const branches = Array.from(new Set(pins.map((p) => p.branch).filter(Boolean))).sort();
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Patch map</h1>
        <p className="mb-5 text-sm text-slate-500">Every live listing on one map. Click a pin for the details, or pick a home from the list on the right. Pins from a postcode (not an exact address) look paler. Counts are for the last 30 days.</p>
        <PatchMap pins={pins} branches={branches} missing={missing} />
      </main>
    </div>
  );
}
