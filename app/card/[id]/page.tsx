export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/lib/supabase/public';
import { formatPrice } from '@/lib/property-utils';

const SELECT = 'id, title, town, postcode, address_line_1, status, price, display_price, listing_type, property_type, bedrooms, bathrooms, tenure, chain_free, epc_rating, council_tax_band, property_images(url, position), branches(name, phone), agents:agency_id(name, phone, status)';

async function load(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await createPublicClient().from('properties').select(SELECT).eq('id', id).maybeSingle();
  const p = data as any;
  return p && p.agents?.status === 'approved' ? p : null;
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const p = await load(params.id);
  if (!p) return { title: 'Property not found', robots: { index: false } };
  const img = [...(p.property_images || [])].sort((a: any, b: any) => a.position - b.position)[0]?.url;
  return { title: `${p.title || 'Property'} | ${formatPrice(p)}`, robots: { index: false, follow: true }, openGraph: { title: `${p.title || 'Property'} | ${formatPrice(p)}`, images: img ? [img] : undefined } };
}

export default async function CardPage({ params }: { params: { id: string } }) {
  const p = await load(params.id);
  if (!p) notFound();
  const imgs = [...(p.property_images || [])].sort((a: any, b: any) => a.position - b.position);
  const phone = (p.branches?.phone || p.agents?.phone || '').trim();
  const facts = [p.bedrooms ? `${p.bedrooms} bed` : '', p.bathrooms ? `${p.bathrooms} bath` : '', p.property_type, p.tenure, p.chain_free ? 'Chain free' : '', p.epc_rating ? `EPC ${p.epc_rating}` : '', p.council_tax_band ? `Council tax band ${p.council_tax_band}` : ''].filter(Boolean);
  const gone = p.status !== 'available';
  return (
    <main className="mx-auto min-h-screen max-w-md bg-white sm:my-6 sm:min-h-0 sm:border sm:border-slate-200" style={{ borderRadius: 3 }}>
      {imgs[0] && /* eslint-disable-next-line @next/next/no-img-element */ <img src={imgs[0].url} alt="" className="aspect-[4/3] w-full bg-slate-100 object-cover" />}
      <div className="p-5">
        {gone && <p className="mb-2 text-sm font-semibold text-amber-700">This home is no longer available.</p>}
        <h1 className="text-xl font-semibold text-slate-900">{p.title || 'Property'}</h1>
        <p className="mt-0.5 text-sm text-slate-600">{[p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ')}</p>
        <p className="mt-2 text-2xl font-semibold text-slate-900">{formatPrice(p)}</p>
        {facts.length > 0 && <p className="mt-2 text-sm text-slate-700">{facts.join(' · ')}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          {phone && <a href={`tel:${phone.replace(/\s+/g, '')}`} className="bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white" style={{ borderRadius: 3 }}>Call {p.agents?.name || 'the agent'}</a>}
          <Link href={`/properties/${p.id}?utm_source=card&utm_medium=share`} className="border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800" style={{ borderRadius: 3 }}>See photos and full details</Link>
        </div>
        <p className="mt-5 text-xs text-slate-500">Marketed by {p.agents?.name}{p.branches?.name ? `, ${p.branches.name}` : ''}. Listed on Homeverb.</p>
      </div>
    </main>
  );
}
