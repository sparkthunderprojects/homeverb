export const runtime = 'edge';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { StatusBadge } from '@/components/property/status-badge';
import { FeatureBox } from '@/components/dashboard/feature-box';
import { ShareBox, type PostRow } from '@/components/dashboard/share-box';
import type { Brief } from '@/lib/social-posts';
import { Building2 } from 'lucide-react';

const money = (n: number | null | undefined) => (n ? `£${Number(n).toLocaleString('en-GB')}` : null);
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (v == null || v === '' ? null : <div className="flex justify-between gap-4 border-t border-slate-100 py-2 text-sm"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-900">{v}</dd></div>);
const box = 'border border-slate-200 bg-white p-5';
const btn = 'border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50';

export default async function ListingDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const { data: p } = await supabase.from('properties').select('*, property_images (url, position), branches (name)').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle();
  if (!p) notFound();

  const [{ data: statRows }, { data: ag }, { data: fs }, { count: usedCount }, { data: accs }, { data: sposts }] = await Promise.all([
    supabase.rpc('agent_listing_stats'),
    supabase.from('agents').select('status').eq('id', au.agent_id).maybeSingle(),
    supabase.from('agency_featured').select('slots').eq('agent_id', au.agent_id).maybeSingle(),
    supabase.from('properties').select('id', { count: 'exact', head: true }).eq('agency_id', au.agent_id).gt('featured_until', new Date().toISOString()),
    supabase.from('social_accounts').select('id, platform, name, status').eq('agent_id', au.agent_id).order('platform'),
    supabase.from('social_posts').select('id, status, scheduled_for, posted_at, external_url, error, metrics, social_accounts(platform, name)').eq('property_id', p.id).order('created_at', { ascending: false }).limit(20),
  ]);
  const { data: agName } = await supabase.from('agents').select('name').eq('id', au.agent_id).maybeSingle();
  const st = ((statRows as any[]) || []).find((r) => r.property_id === p.id);
  const images = ((p.property_images as { url: string; position: number }[]) || []).sort((a, b) => a.position - b.position);
  const isRes = p.market === 'residential';
  const eligible = isRes && p.status === 'available' && ag?.status === 'approved';
  const reason = !isRes ? 'Only residential homes can be featured.' : ag?.status !== 'approved' ? 'Your agency must be approved before it can feature homes.' : 'Only homes that are available can be featured.';
  const price = p.display_price || money(p.price) || '—';
  const addr = [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ');
  const brief: Brief = { id: p.id, address: [p.town, p.postcode].filter(Boolean).join(' ') || addr, price, beds: p.bedrooms ?? null, type: p.property_type ?? null, forRent: p.listing_type === 'rent', summary: p.description || '', agency: (agName as any)?.name || '' };
  const postRows: PostRow[] = ((sposts as any[]) || []).map((r) => ({ id: r.id, platform: r.social_accounts?.platform, account: r.social_accounts?.name || '', status: r.status, when: new Date(r.posted_at || r.scheduled_for).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), url: r.external_url, error: r.error, metrics: r.metrics || {} })).filter((r) => r.platform);
  const feats: string[] = Array.isArray(p.features) ? p.features : [];

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link href="/dashboard/listings" className="text-sm text-teal-800 underline-offset-4 hover:underline">Back to listings</Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="ag-display text-3xl font-semibold text-slate-900">{p.title || 'Untitled'}</h1>
            <p className="mt-1 text-slate-600">{addr}</p>
            <div className="mt-2 flex items-center gap-3"><StatusBadge status={p.status} /><span className="text-xl font-semibold text-slate-900">{price}</span>{p.price_qualifier && <span className="text-sm text-slate-500">{p.price_qualifier}</span>}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/dashboard/listings/${p.id}/edit`} className="bg-[#124E50] px-4 py-2 text-sm font-semibold text-white hover:opacity-90" style={{ borderRadius: 3 }}>Edit listing</Link>
            <Link href={`/properties/${p.id}`} className={btn} style={{ borderRadius: 3 }}>View on Homeverb</Link>
          </div>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="space-y-5">
            <section className={box} style={{ borderRadius: 3 }}>
              {images.length ? (
                <div className="grid grid-cols-4 gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={images[0].url} alt="" className="col-span-4 aspect-[16/9] w-full bg-slate-100 object-cover sm:col-span-4" style={{ borderRadius: 3 }} />
                  {images.slice(1, 9).map((im) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={im.url} src={im.url} alt="" className="aspect-[4/3] w-full bg-slate-100 object-cover" style={{ borderRadius: 3 }} loading="lazy" />
                  ))}
                </div>
              ) : (
                <div className="flex aspect-[16/9] items-center justify-center bg-slate-100 text-slate-400" style={{ borderRadius: 3 }}><Building2 className="h-8 w-8" /></div>
              )}
              <p className="mt-2 text-xs text-slate-500">{images.length} {images.length === 1 ? 'photo' : 'photos'}. Add or change photos in Edit listing.</p>
            </section>

            {p.description && <section className={box} style={{ borderRadius: 3 }}><h2 className="font-semibold text-slate-900">Description</h2><p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">{p.description}</p></section>}
            {feats.length > 0 && <section className={box} style={{ borderRadius: 3 }}><h2 className="font-semibold text-slate-900">Key features</h2><ul className="mt-2 grid gap-x-6 gap-y-1 text-sm text-slate-700 sm:grid-cols-2">{feats.map((f) => <li key={f}>{f}</li>)}</ul></section>}

            <section className={box} style={{ borderRadius: 3 }}>
              <h2 className="font-semibold text-slate-900">Details</h2>
              <dl className="mt-2 grid gap-x-8 sm:grid-cols-2">
                <div>
                  <Row k="Type" v={[p.listing_type === 'rent' ? 'To rent' : 'For sale', p.property_type].filter(Boolean).join(' · ')} />
                  <Row k="Bedrooms" v={p.bedrooms} /><Row k="Bathrooms" v={p.bathrooms} /><Row k="Reception rooms" v={p.reception_rooms} />
                  <Row k="Floor area" v={p.floor_area_sqm ? `${Math.round(Number(p.floor_area_sqm) * 10.764)} sq ft (${Math.round(Number(p.floor_area_sqm))} sq m)` : null} />
                </div>
                <div>
                  <Row k="Tenure" v={p.tenure} /><Row k="Lease years left" v={p.lease_years} />
                  <Row k="Ground rent (a year)" v={money(p.ground_rent_pa)} /><Row k="Service charge (a year)" v={money(p.service_charge_pa)} />
                  <Row k="EPC rating" v={p.epc_rating} /><Row k="Council tax band" v={p.council_tax_band} />
                  <Row k="Chain free" v={p.chain_free ? 'Yes' : null} /><Row k="New home" v={p.new_home ? 'Yes' : null} />
                </div>
              </dl>
              <dl className="mt-1">
                <Row k="Your reference" v={p.reference} />
                <Row k="Branch" v={(p.branches as any)?.name ?? (p.branches as any)?.[0]?.name} />
                <Row k="Listed" v={p.created_at ? new Date(p.created_at).toLocaleDateString('en-GB') : null} />
                <Row k="Last updated" v={p.updated_at ? new Date(p.updated_at).toLocaleDateString('en-GB') : null} />
              </dl>
              {(p.floorplan_url || p.virtual_tour_url || p.video_url) && (
                <p className="mt-3 flex flex-wrap gap-4 text-sm">
                  {p.floorplan_url && <a href={p.floorplan_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal-700 hover:underline">Floorplan</a>}
                  {p.virtual_tour_url && <a href={p.virtual_tour_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal-700 hover:underline">Virtual tour</a>}
                  {p.video_url && <a href={p.video_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal-700 hover:underline">Video</a>}
                </p>
              )}
            </section>
          </div>

          <aside className="space-y-5">
            <section className={box} style={{ borderRadius: 3 }}>
              <h2 className="font-semibold text-slate-900">Last 30 days</h2>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[['Views', st?.views_30d ?? 0], ['Saves', st?.saves_30d ?? 0], ['Enquiries', st?.enquiries_30d ?? 0]].map(([l, v]) => (
                  <div key={l as string} className="border border-slate-200 bg-slate-50 px-2 py-3" style={{ borderRadius: 3 }}><p className="text-xl font-semibold text-slate-900">{v as number}</p><p className="text-xs text-slate-500">{l as string}</p></div>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">{st?.views_total ?? 0} views in total.</p>
            </section>

            <FeatureBox propertyId={p.id} featuredUntil={p.featured_until ?? null} slots={fs?.slots ?? 0} used={usedCount ?? 0} eligible={eligible} reason={reason} />

            <ShareBox brief={brief} accounts={((accs as any[]) || []) as any} images={images.map((i) => i.url)} posts={postRows} />

            <section className={box} style={{ borderRadius: 3 }}>
              <h2 className="font-semibold text-slate-900">Tools for this listing</h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li><Link href={`/dashboard/listings/${p.id}/edit`} className="font-semibold text-teal-700 hover:underline">Edit listing</Link></li>
                <li><Link href={`/dashboard/listings/${p.id}/brochure`} className="font-semibold text-teal-700 hover:underline">Brochure and social posts</Link></li>
                <li><Link href={`/dashboard/listings/${p.id}/matches`} className="font-semibold text-teal-700 hover:underline">Matching applicants</Link></li>
                <li><Link href={`/dashboard/listings/${p.id}/report`} className="font-semibold text-teal-700 hover:underline">Vendor report</Link></li>
                <li><Link href={`/dashboard/progression/${p.id}`} className="font-semibold text-teal-700 hover:underline">Sale timeline</Link></li>
              </ul>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
