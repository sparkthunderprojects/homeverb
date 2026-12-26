export const runtime = 'edge';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { PrintButton } from '@/components/report/print-button';
import { SocialPosts } from '@/components/dashboard/social-posts';
import { formatPrice } from '@/lib/property-utils';
import { SITE_URL } from '@/lib/site';

export const metadata = { title: 'Brochure and posts', robots: { index: false } };

const label = (s?: string | null) => (s ? s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : '');

export default async function BrochurePage({ params }: { params: { id: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: p }, { data: a }] = await Promise.all([
    supabase.from('properties').select('*, property_images (url, caption, position)').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle(),
    supabase.from('agents').select('name, branch_name, phone, email, logo_url, street, city, postcode').eq('id', au.agent_id).maybeSingle(),
  ]);
  if (!p || !a) notFound();
  const images: { url: string; caption: string | null }[] = (p.property_images || []).slice().sort((x: any, y: any) => x.position - y.position);
  const features: string[] = Array.isArray(p.features) ? p.features.filter((f: any) => typeof f === 'string' && f.trim()) : [];
  const price = formatPrice(p);
  const address = [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ');
  const link = `${SITE_URL}/properties/${p.id}`;
  const facts: [string, string][] = ([
    ['Property type', label(p.property_type)],
    ['Bedrooms', p.bedrooms != null ? String(p.bedrooms) : ''],
    ['Bathrooms', p.bathrooms != null ? String(p.bathrooms) : ''],
    ['Tenure', label(p.tenure)],
    ['Council tax band', p.council_tax_band || ''],
    ['EPC rating', p.epc_rating || ''],
    ['Floor area', p.floor_area_sqm ? `${Math.round(Number(p.floor_area_sqm))} sq m` : ''],
    [p.listing_type === 'rent' ? 'Furnishing' : 'Chain', p.listing_type === 'rent' ? label(p.furnished) : p.chain_free ? 'Chain free' : ''],
  ] as [string, string][]).filter(([, v]) => v);
  return (
    <div className="min-h-screen bg-slate-50 print:bg-white">
      <div className="print:hidden"><AgentNav userEmail={user.email || ''} /></div>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
        <div className="mb-5 print:hidden">
          <Link href={`/dashboard/listings/${p.id}/edit`} className="text-sm text-teal-800 underline-offset-4 hover:underline">Back to the listing</Link>
          <h1 className="mt-2 ag-display text-3xl font-semibold text-slate-900">Brochure and social posts</h1>
          <p className="mt-1 text-sm text-slate-600">The brochure is built from this listing and your agency details. Print it or save it as a PDF. Change the listing and the brochure changes with it.</p>
          <div className="mt-3"><PrintButton /></div>
        </div>

        <article className="border border-slate-200 bg-white p-8 print:border-0 print:p-0" style={{ breakInside: 'avoid' }}>
          <header className="mb-5 flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-3">
              {a.logo_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={a.logo_url} alt="" className="h-12 w-auto max-w-[8rem] object-contain" />}
              <div><p className="text-lg font-semibold text-slate-900">{a.name}</p>{a.branch_name && <p className="text-xs text-slate-500">{a.branch_name}</p>}</div>
            </div>
            <div className="text-right text-xs text-slate-600">{a.phone && <p>{a.phone}</p>}{a.email && <p>{a.email}</p>}</div>
          </header>
          {images[0] && /* eslint-disable-next-line @next/next/no-img-element */ <img src={images[0].url} alt={images[0].caption || address} className="mb-5 h-80 w-full object-cover print:h-72" />}
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div><h2 className="text-2xl font-semibold text-slate-900">{p.title || address}</h2><p className="text-sm text-slate-600">{address}</p></div>
            <p className="text-2xl font-semibold text-slate-900">{price}</p>
          </div>
          {facts.length > 0 && <dl className="mb-5 grid grid-cols-2 gap-x-6 gap-y-1 border-y border-slate-200 py-3 text-sm sm:grid-cols-4">{facts.map(([k, v]) => <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="font-medium text-slate-900">{v}</dd></div>)}</dl>}
          {p.description && <div className="mb-5 space-y-2 text-sm leading-relaxed text-slate-800">{String(p.description).split(/\n{2,}|\n/).filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}</div>}
          {features.length > 0 && <div className="mb-5"><h3 className="mb-1 text-sm font-semibold text-slate-900">Key features</h3><ul className="grid list-disc grid-cols-1 gap-x-6 pl-5 text-sm text-slate-800 sm:grid-cols-2">{features.map((f) => <li key={f}>{f}</li>)}</ul></div>}
          {images.length > 1 && <div className="mb-5 grid grid-cols-2 gap-2">{images.slice(1, 5).map((i) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={i.url} src={i.url} alt={i.caption || ''} className="h-40 w-full object-cover" />)}</div>}
          <footer className="border-t border-slate-200 pt-3 text-xs text-slate-600">
            <p>Details are as supplied by the seller or landlord and should be checked before you rely on them. Viewing by appointment with {a.name}.</p>
            <p className="mt-1">{link}</p>
          </footer>
        </article>

        <div className="mt-8 print:hidden"><SocialPosts address={address} price={price} beds={p.bedrooms} type={label(p.property_type)} listingType={p.listing_type} agency={a.name} link={link} features={features.slice(0, 3)} /></div>
      </main>
    </div>
  );
}
