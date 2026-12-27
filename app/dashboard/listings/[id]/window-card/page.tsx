export const runtime = 'edge';
import { notFound, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { PrintButton } from '@/components/report/print-button';
import { SITE_URL } from '@/lib/site';

export const metadata = { title: 'Window card', robots: { index: false } };

export default async function WindowCardPage({ params, searchParams }: { params: { id: string }; searchParams: { size?: string; epc?: string; fp?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: p } = await supabase.from('properties').select('id, title, address_line_1, town, postcode, price, display_price, price_qualifier, listing_type, bedrooms, property_type, epc_rating, chain_free, tenure, property_images(url, position)').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle();
  if (!p) notFound();
  const { data: ag } = await supabase.from('agents').select('name, phone, logo_url').eq('id', au.agent_id).maybeSingle();
  const land = searchParams.size === 'landscape';
  const showEpc = searchParams.epc !== '0';
  const url = `${SITE_URL}/properties/${p.id}?utm_source=window&utm_medium=print`;
  const svg = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
  const img = ((p.property_images as any[]) || []).sort((a, b) => a.position - b.position)[0]?.url;
  const price = p.display_price || (p.price ? `£${Number(p.price).toLocaleString('en-GB')}${p.listing_type === 'rent' ? ' pcm' : ''}` : 'Price on application');
  const facts = [p.bedrooms != null ? `${p.bedrooms} bed` : null, p.property_type ? String(p.property_type).replace(/[-_]/g, ' ') : null, showEpc && p.epc_rating ? `EPC ${p.epc_rating}` : null, p.chain_free ? 'Chain free' : null].filter(Boolean).join(' · ');
  const q = (o: Record<string, string>) => '?' + new URLSearchParams({ size: land ? 'landscape' : 'portrait', epc: showEpc ? '1' : '0', ...o }).toString();
  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <div className="print:hidden"><AgentNav userEmail={user.email || ''} /></div>
      <main className="mx-auto max-w-4xl px-4 py-6 print:p-0">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm print:hidden">
          <a href={q({ size: 'portrait' })} className={`border px-3 py-1.5 ${!land ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-300 bg-white'}`} style={{ borderRadius: 3 }}>A4 portrait</a>
          <a href={q({ size: 'landscape' })} className={`border px-3 py-1.5 ${land ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-300 bg-white'}`} style={{ borderRadius: 3 }}>A4 landscape</a>
          <a href={q({ epc: showEpc ? '0' : '1' })} className="border border-slate-300 bg-white px-3 py-1.5" style={{ borderRadius: 3 }}>{showEpc ? 'Hide EPC' : 'Show EPC'}</a>
          <PrintButton />
          <span className="text-xs text-slate-500">In the print box choose A4{land ? ' and landscape' : ''}, and turn headers and footers off.</span>
        </div>
        <style>{`@media print{@page{size:A4 ${land ? 'landscape' : 'portrait'};margin:0}}`}</style>
        <div className={`mx-auto bg-white p-8 text-center shadow print:shadow-none ${land ? 'grid grid-cols-2 items-center gap-8 text-left' : ''}`} style={{ width: land ? '297mm' : '210mm', minHeight: land ? '210mm' : '297mm', maxWidth: '100%' }}>
          {img /* eslint-disable-next-line @next/next/no-img-element */ && <img src={img} alt="" className="w-full object-cover" style={{ height: land ? '150mm' : '110mm', borderRadius: 3 }} />}
          <div>
            <p className={`${land ? 'mt-0' : 'mt-6'} font-bold text-slate-900`} style={{ fontSize: 44 }}>{price}</p>
            {p.price_qualifier && <p className="text-lg text-slate-600">{p.price_qualifier}</p>}
            <p className="mt-2 text-2xl text-slate-900">{[p.address_line_1, p.town].filter(Boolean).join(', ')}</p>
            <p className="mt-1 text-lg capitalize text-slate-600">{facts}</p>
            <div className={`my-6 ${land ? '' : 'mx-auto'}`} style={{ width: 140, height: 140 }} dangerouslySetInnerHTML={{ __html: svg }} />
            <p className="text-lg text-slate-700">Scan to see photos and book a viewing</p>
            <div className={`mt-4 flex items-center gap-4 ${land ? '' : 'justify-center'}`}>
              {ag?.logo_url /* eslint-disable-next-line @next/next/no-img-element */ && <img src={ag.logo_url} alt="" style={{ maxHeight: 48, maxWidth: 160 }} />}
              <p className="text-lg font-semibold text-slate-900">{ag?.name}{ag?.phone ? ` · ${ag.phone}` : ''}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
