export const runtime = 'edge';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { Comparables, type Comp } from '@/components/agents/comparables';
import { lookupPostcodeWithFallback, lookupManyWithFallback, nearbyPostcodes, splitPostcode } from '@/lib/postcodes';
import { getSectorRaw, toSales } from '@/lib/sold-store';
import { sectorOf, soldAddress } from '@/lib/sold-utils';
import { milesBetween } from '@/lib/places';

export const metadata = { title: 'Sold prices nearby', robots: { index: false } };
const TYPE_MAP: Record<string, string> = { detached: 'D', 'semi-detached': 'S', semi: 'S', terraced: 'T', terrace: 'T', flat: 'F', apartment: 'F', maisonette: 'F' };

export default async function ComparablesPage({ params }: { params: { id: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: v } = await supabase.from('valuation_requests').select('id, address, postcode, property_type, bedrooms').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle();
  if (!v) notFound();
  const subj = v.postcode ? await lookupPostcodeWithFallback(v.postcode) : null;
  let all: Comp[] = [];
  let trend: any = null, areaName: string | null = null;
  if (subj) {
    const near = (await nearbyPostcodes(v.postcode, 600)).filter((p) => p.miles <= 1.1);
    const sectors = new Set<string>([sectorOf(v.postcode)!, ...near.map((p) => sectorOf(p.pc)!)].filter(Boolean));
    const list = Array.from(sectors).slice(0, 6);
    const raws = await Promise.all(list.map(async (s) => { const [o, d] = s.split(' '); return (await getSectorRaw(o, d)) || []; }));
    const cut = new Date(); cut.setMonth(cut.getMonth() - 24);
    const iso = cut.toISOString().slice(0, 10);
    const sales = raws.flatMap((r) => toSales(r as any)).filter((s) => s.date.slice(0, 10) >= iso);
    const pcs = Array.from(new Set(sales.map((s) => s.pc)));
    const geo = await lookupManyWithFallback(pcs);
    for (const s of sales) {
      const sp = splitPostcode(s.pc);
      const g = sp ? geo.get(sp.out + sp.inn) : null;
      if (!g) continue;
      const miles = milesBetween(subj.lat, subj.lng, g.lat, g.lng);
      if (miles > 1) continue;
      all.push({ price: s.price, date: s.date, type: s.type, tenure: s.tenure, address: soldAddress(s as any), lat: g.lat, lng: g.lng, miles });
    }
    all = all.sort((a, b) => a.miles - b.miles).slice(0, 500);
    if (subj.laCode) {
      const { data: h } = await supabase.from('hpi_latest').select('name, average_price, change_12m, month').eq('code', subj.laCode).maybeSingle();
      if (h) { trend = { avg: h.average_price, change: h.change_12m, month: h.month }; areaName = h.name; }
    }
  }
  const t = (v.property_type || '').toLowerCase();
  const subType = Object.entries(TYPE_MAP).find(([k]) => t.includes(k))?.[1] || null;
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="print:hidden"><AgentNav userEmail={user.email || ''} /></div>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Link href="/dashboard/valuations" className="hv-link print:hidden" style={{ fontSize: 13 }}>Back to valuation requests</Link>
        <h1 className="ag-display mt-1 text-4xl font-semibold text-slate-900">Sold prices nearby</h1>
        <p className="mb-5 text-sm text-slate-500">{v.address}{v.postcode ? `, ${v.postcode}` : ''}{v.bedrooms ? ` · ${v.bedrooms} bed` : ''}{v.property_type ? ` · ${v.property_type}` : ''}</p>
        {subj ? <Comparables subject={{ lat: subj.lat, lng: subj.lng, label: v.address, type: subType }} all={all} trend={trend} areaName={areaName} />
          : <p className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">We could not find a map position for this postcode{v.postcode ? ` (${v.postcode})` : ''}, so we cannot show nearby sales.</p>}
        {subj && <p className="mt-4 text-sm print:hidden"><Link className="hv-link" href={`/dashboard/area-pack?pc=${encodeURIComponent(v.postcode || '')}`}>Add to an area pack for this postcode</Link></p>}
      </main>
    </div>
  );
}
