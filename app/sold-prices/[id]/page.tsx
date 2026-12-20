export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { PROPERTY_TYPES, gbp, niceDate, pctChange, sectorOf, soldAddress, titleCase, type AreaSummary } from '@/lib/sold-utils';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function load(id: string) {
  if (!UUID.test(id)) return null;
  const supabase = await createSupabaseServerClient();
  const { data: addr } = await supabase.from('sold_addresses').select('id,paon,saon,street,locality,town,district,county,postcode,property_type').eq('id', id).maybeSingle();
  if (!addr) return null;
  const { data: history } = await supabase.from('sold_history').select('id,price,sold_on,property_type,new_build,tenure,prev_price,prev_sold_on').eq('address_id', id).order('sold_on', { ascending: false });
  return { supabase, addr: addr as any, history: (history || []) as any[] };
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const d = await load(params.id);
  if (!d) return { title: 'Sold prices | Homeverb' };
  return { title: `${soldAddress(d.addr)} ${d.addr.postcode || ''} sold prices | Homeverb`.replace(/\s+/g, ' '), description: `Sale history for ${soldAddress(d.addr)}.` };
}

export default async function SoldAddressPage({ params }: { params: { id: string } }) {
  const d = await load(params.id);
  if (!d) notFound();
  const { supabase, addr, history } = d;
  const sector = sectorOf(addr.postcode);

  let area: AreaSummary | null = null;
  let nearby: any[] = [];
  if (sector) {
    const [{ data: s }, { data: n }] = await Promise.all([
      supabase.rpc('sold_area_summary', { p_q: sector }),
      supabase.rpc('search_sold', { p_q: sector, p_limit: 8 }),
    ]);
    area = s as AreaSummary;
    nearby = ((n || []) as any[]).filter((r) => r.address_id !== addr.id).slice(0, 6);
  }
  const latest = history[0];
  const first = history[history.length - 1];
  const overall = latest && first && history.length > 1 ? pctChange(latest.price, first.price) : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <Link href={addr.postcode ? `/sold-prices?q=${encodeURIComponent(addr.postcode)}` : '/sold-prices'} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline"><ArrowLeft className="h-4 w-4" /> Sold prices{addr.postcode ? ` in ${addr.postcode}` : ''}</Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{soldAddress(addr)}</h1>
        <p className="mt-1 text-slate-500">{[addr.postcode, titleCase(addr.district)].filter(Boolean).join(' · ')}</p>
        <p className="mt-1 text-sm text-slate-500">{[addr.property_type ? PROPERTY_TYPES[addr.property_type] : null, latest?.tenure ? titleCase(latest.tenure) : null].filter(Boolean).join(' · ')}</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">Sale history</h2>
              {overall != null && <p className={`text-sm font-semibold ${overall >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{overall >= 0 ? '+' : ''}{overall.toFixed(0)}% since {niceDate(first.sold_on)}</p>}
            </div>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No sales recorded for this address.</p>
            ) : (
              <table className="mt-3 w-full text-sm">
                <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500"><th className="py-2 font-semibold">Sold</th><th className="py-2 font-semibold">Price</th><th className="py-2 font-semibold">Change</th><th className="hidden py-2 font-semibold sm:table-cell">Details</th></tr></thead>
                <tbody>
                  {history.map((h) => {
                    const c = pctChange(h.price, h.prev_price);
                    return (
                      <tr key={h.id} className="border-b border-slate-100 last:border-0">
                        <td className="py-2.5 text-slate-700">{niceDate(h.sold_on)}</td>
                        <td className="py-2.5 font-bold text-slate-900">{gbp(h.price)}</td>
                        <td className={`py-2.5 font-medium ${c == null ? 'text-slate-400' : c >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{c == null ? '—' : `${c >= 0 ? '+' : ''}${c.toFixed(0)}%`}</td>
                        <td className="hidden py-2.5 text-slate-500 sm:table-cell">{[h.new_build ? 'New build' : null, h.tenure ? titleCase(h.tenure) : null].filter(Boolean).join(' · ')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>

          <aside className="space-y-4">
            {area && area.count > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-semibold text-slate-900">Around {sector}</h3>
                <p className="mt-2 text-2xl font-bold text-slate-900">{gbp(area.median)}</p>
                <p className="text-xs text-slate-500">median price across {area.count.toLocaleString()} sales</p>
                <Link href={`/sold-prices?q=${encodeURIComponent(sector as string)}`} className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline">See sold prices nearby</Link>
              </div>
            )}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="font-semibold text-slate-900">On the market now</h3>
              <p className="mt-1 text-sm text-slate-500">Homes for sale near {addr.postcode || titleCase(addr.town)}.</p>
              <Link href={`/properties?location=${encodeURIComponent(addr.postcode || addr.town || '')}`} className="mt-3 block rounded-lg bg-[#124E50] px-3 py-2 text-center text-sm font-semibold text-white hover:opacity-90">Homes for sale</Link>
            </div>
          </aside>
        </div>

        {nearby.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 text-lg font-bold text-slate-900">Recent sales nearby</h2>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {nearby.map((r) => (
                <li key={r.transaction_id} className="flex items-center justify-between gap-4 p-3.5 hover:bg-slate-50">
                  <Link href={`/sold-prices/${r.address_id}`} className="min-w-0 truncate text-sm font-medium text-slate-900 hover:text-teal-700">{soldAddress(r)}</Link>
                  <span className="shrink-0 text-right text-sm"><span className="font-bold text-slate-900">{gbp(r.price)}</span> <span className="text-xs text-slate-500">{niceDate(r.sold_on)}</span></span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="mt-8 text-xs text-slate-400">Sold price data is for information only. Figures may not include every sale.</p>
      </main>
      <PublicFooter />
    </div>
  );
}
