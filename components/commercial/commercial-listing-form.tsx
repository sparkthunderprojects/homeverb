'use client';

import { bumpPublicData } from '@/lib/revalidate';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { deleteImage, uploadImage } from '@/lib/upload';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { COMMERCIAL_USES, SQFT_PER_SQM } from '@/lib/commercial';

type Img = { id: string; url: string; position: number };
const s = (v: unknown) => (v == null ? '' : String(v));
const num = (v: string) => (v === '' ? null : Number(v));

/** One form for adding and editing a commercial listing. Only the basics are required; every other field is optional. */
export function CommercialListingForm({
  agencyId,
  property: p,
  images: initialImages = [],
  profiles = [],
}: {
  agencyId: string;
  property?: any;
  images?: Img[];
  profiles?: { id: string; full_name: string }[];
}) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const editing = Boolean(p);
  const [f, setF] = useState({
    listing_type: s(p?.listing_type) || 'rent', status: s(p?.status) || 'available', commercial_use: s(p?.commercial_use) || 'office',
    title: s(p?.title), price: s(p?.price), price_qualifier: s(p?.price_qualifier), floor_area_sqft: s(p?.floor_area_sqft),
    address_line_1: s(p?.address_line_1), town: s(p?.town), county: s(p?.county), postcode: s(p?.postcode),
    tenure: s(p?.tenure), lease_years: s(p?.lease_years), lease_terms: s(p?.lease_terms), service_charge_pa: s(p?.service_charge_pa),
    rateable_value: s(p?.rateable_value), vat: p?.vat_applicable === true ? 'yes' : p?.vat_applicable === false ? 'no' : '',
    use_class: s(p?.use_class), epc_rating: s(p?.epc_rating), parking_spaces: s(p?.parking_spaces), available_from: s(p?.available_from),
    income_pa: s(p?.income_pa), tenancy_summary: s(p?.tenancy_summary), description: s(p?.description),
    features: Array.isArray(p?.features) ? p.features.join('\n') : '', negotiator_id: s(p?.negotiator_id),
  });
  const [images, setImages] = useState<Img[]>(initialImages);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dup, setDup] = useState<{ id: string; title: string | null } | null>(null);
  const set = (k: string, v: string) => setF((x) => ({ ...x, [k]: v }));
  const rent = f.listing_type === 'rent';

  const makeMain = async (id: string) => {
    const lowest = Math.min(...images.map((i) => i.position));
    await sb.from('property_images').update({ is_primary: false }).eq('property_id', p.id);
    const { error: e } = await sb.from('property_images').update({ position: lowest - 1, is_primary: true }).eq('id', id);
    if (e) return setError('Could not change the main photo.');
    setImages((list) => list.map((i) => (i.id === id ? { ...i, position: lowest - 1 } : i)).sort((a, b) => a.position - b.position));
  };
  const removeImage = async (img: Img) => {
    if (!window.confirm('Remove this photo?')) return;
    const { error: e } = await sb.from('property_images').delete().eq('id', img.id);
    if (e) return setError('Could not remove that photo.');
    await deleteImage(img.url);
    setImages((list) => list.filter((i) => i.id !== img.id));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setDup(null); setBusy(true);
    try {
      const pc = f.postcode.trim().toUpperCase();
      if (!editing && pc && f.address_line_1.trim()) {
        const { data: existing } = await sb.from('properties').select('id,title').ilike('postcode', pc).ilike('address_line_1', f.address_line_1.trim()).eq('market', 'commercial').neq('status', 'withdrawn').limit(1);
        if (existing?.length) { setDup(existing[0]); setBusy(false); return; }
      }
      let lat: number | null = p?.latitude ?? null, lng: number | null = p?.longitude ?? null;
      if (pc && (!editing || pc !== s(p?.postcode).toUpperCase())) {
        lat = null; lng = null;
        try {
          const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(pc.replace(/\s+/g, ''))}`);
          if (r.ok) { const j = await r.json(); lat = j.result?.latitude ?? null; lng = j.result?.longitude ?? null; }
        } catch {}
      }
      const sqft = num(f.floor_area_sqft);
      const row: Record<string, unknown> = {
        market: 'commercial', property_type: 'commercial', commercial_use: f.commercial_use,
        listing_type: f.listing_type, title: f.title.trim(), description: f.description.trim() || null,
        price: num(f.price), price_qualifier: f.price_qualifier || null,
        floor_area_sqft: sqft, floor_area_sqm: sqft ? Math.round(sqft / SQFT_PER_SQM) : null,
        address_line_1: f.address_line_1.trim(), town: f.town.trim() || null, county: f.county.trim() || null, postcode: pc || null, latitude: lat, longitude: lng,
        tenure: !rent && f.tenure ? f.tenure : null, lease_years: !rent && f.tenure === 'leasehold' ? num(f.lease_years) : null,
        lease_terms: rent ? f.lease_terms.trim() || null : null, service_charge_pa: num(f.service_charge_pa), rateable_value: num(f.rateable_value),
        vat_applicable: f.vat === 'yes' ? true : f.vat === 'no' ? false : null, use_class: f.use_class.trim() || null,
        epc_rating: f.epc_rating || null, parking_spaces: num(f.parking_spaces), available_from: rent && f.available_from ? f.available_from : null,
        income_pa: !rent ? num(f.income_pa) : null, tenancy_summary: !rent ? f.tenancy_summary.trim() || null : null,
        negotiator_id: f.negotiator_id || null,
        features: f.features.split('\n').map((x: string) => x.trim()).filter(Boolean),
      };
      let id: string;
      if (editing) {
        const { error: ue } = await sb.from('properties').update({ ...row, status: f.status, withdrawn_at: f.status === 'withdrawn' ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq('id', p.id).eq('agency_id', agencyId);
        if (ue) throw new Error(ue.message);
        id = p.id;
      } else {
        const { data: prop, error: pe } = await sb.from('properties').insert({ ...row, agency_id: agencyId, status: 'available' }).select('id').single();
        if (pe || !prop) throw new Error(pe?.message || 'Could not create the listing');
        id = prop.id;
      }
      let pos = images.length ? Math.max(...images.map((i) => i.position)) + 1 : 0;
      for (let i = 0; i < files.length; i++) {
        const url = await uploadImage(files[i], `${agencyId}/${id}`);
        await sb.from('property_images').insert({ property_id: id, url, position: pos++, is_primary: images.length === 0 && i === 0 });
      }
      router.push('/dashboard/listings');
      bumpPublicData(); router.refresh();
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this listing permanently? This cannot be undone. To keep a record, set the status to Withdrawn instead.')) return;
    setBusy(true);
    const { error: de } = await sb.from('properties').delete().eq('id', p.id).eq('agency_id', agencyId);
    if (de) { setBusy(false); return setError('Could not delete it, probably because it has enquiries attached. Set the status to Withdrawn instead.'); }
    router.push('/dashboard/listings');
    bumpPublicData(); router.refresh();
  };

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
  const label = 'block text-xs font-medium text-slate-600';
  const card = 'grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2';
  return (
    <form onSubmit={submit} className="space-y-6">
      {dup && <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">This address is already on Homeverb: <Link className="font-semibold underline" href={`/commercial/properties/${dup.id}`} target="_blank">{dup.title || 'view listing'}</Link>. Check it before adding a duplicate.</div>}
      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className={card}>
        <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">The basics <span className="font-normal text-slate-500">· everything else is optional</span></h2>
        <label className={label}>For<select disabled={editing} className={input} value={f.listing_type} onChange={(e) => set('listing_type', e.target.value)}><option value="rent">To let</option><option value="sale">For sale</option></select></label>
        <label className={label}>Use<select className={input} value={f.commercial_use} onChange={(e) => set('commercial_use', e.target.value)}>{COMMERCIAL_USES.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}</select></label>
        {editing && <label className={label}>Status<select className={input} value={f.status} onChange={(e) => set('status', e.target.value)}><option value="available">Available</option><option value="under_offer">Under offer</option><option value="sold">Sold</option><option value="let">Let</option><option value="withdrawn">Withdrawn</option></select></label>}
        <label className={`${label} sm:col-span-2`}>Headline<input required className={input} maxLength={140} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Grade A office suite, second floor" /></label>
        <label className={label}>Size (sq ft)<input required type="number" min={1} className={input} value={f.floor_area_sqft} onChange={(e) => set('floor_area_sqft', e.target.value)} /></label>
        <label className={label}>{rent ? 'Rent (£ per year)' : 'Price (£)'}<input required type="number" min={0} className={input} value={f.price} onChange={(e) => set('price', e.target.value)} /></label>
        <label className={label}>Price qualifier<select className={input} value={f.price_qualifier} onChange={(e) => set('price_qualifier', e.target.value)}><option value="">None</option><option>Guide price</option><option>Offers in excess of</option><option>Offers over</option><option>Price on application</option></select></label>
      </section>

      <section className={card}>
        <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">Address</h2>
        <label className={`${label} sm:col-span-2`}>Address line 1<input required className={input} value={f.address_line_1} onChange={(e) => set('address_line_1', e.target.value)} /></label>
        <label className={label}>Town / city<input required className={input} value={f.town} onChange={(e) => set('town', e.target.value)} /></label>
        <label className={label}>County<input className={input} value={f.county} onChange={(e) => set('county', e.target.value)} /></label>
        <label className={label}>Postcode<input required className={input} value={f.postcode} onChange={(e) => set('postcode', e.target.value)} /></label>
      </section>

      <section className={card}>
        <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">Terms and details <span className="font-normal text-slate-500">· leave blank if you would rather talk it through with enquirers</span></h2>
        {rent ? (<>
          <label className={label}>Lease terms<input className={input} value={f.lease_terms} onChange={(e) => set('lease_terms', e.target.value)} placeholder="New lease, from 3 years" /></label>
          <label className={label}>Available from<input type="date" className={input} value={f.available_from} onChange={(e) => set('available_from', e.target.value)} /></label>
        </>) : (<>
          <label className={label}>Tenure<select className={input} value={f.tenure} onChange={(e) => set('tenure', e.target.value)}><option value="">Not stated</option><option value="freehold">Freehold</option><option value="leasehold">Leasehold</option></select></label>
          {f.tenure === 'leasehold' && <label className={label}>Years left on lease<input type="number" min={0} className={input} value={f.lease_years} onChange={(e) => set('lease_years', e.target.value)} /></label>}
          <label className={label}>Income (£ a year)<input type="number" min={0} className={input} value={f.income_pa} onChange={(e) => set('income_pa', e.target.value)} /></label>
          <label className={`${label} sm:col-span-2`}>Tenancy summary<textarea rows={3} className={input} value={f.tenancy_summary} onChange={(e) => set('tenancy_summary', e.target.value)} placeholder="Tenants and lease lengths" /></label>
        </>)}
        <label className={label}>Service charge (£ a year)<input type="number" min={0} className={input} value={f.service_charge_pa} onChange={(e) => set('service_charge_pa', e.target.value)} /></label>
        <label className={label}>Rateable value (£)<input type="number" min={0} className={input} value={f.rateable_value} onChange={(e) => set('rateable_value', e.target.value)} /></label>
        <label className={label}>VAT<select className={input} value={f.vat} onChange={(e) => set('vat', e.target.value)}><option value="">Not stated</option><option value="yes">Applicable</option><option value="no">Not applicable</option></select></label>
        <label className={label}>Use class<input className={input} value={f.use_class} onChange={(e) => set('use_class', e.target.value)} placeholder="E" /></label>
        <label className={label}>EPC rating<select className={input} value={f.epc_rating} onChange={(e) => set('epc_rating', e.target.value)}><option value="">Not stated</option>{['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className={label}>Parking spaces<input type="number" min={0} className={input} value={f.parking_spaces} onChange={(e) => set('parking_spaces', e.target.value)} /></label>
        <label className={label}>Named agent<select className={input} value={f.negotiator_id} onChange={(e) => set('negotiator_id', e.target.value)}><option value="">Not set</option>{profiles.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}</select></label>
        <label className={`${label} sm:col-span-2`}>Description<textarea rows={6} className={input} value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
        <label className={`${label} sm:col-span-2`}>Key features (one per line)<textarea rows={4} className={input} value={f.features} onChange={(e) => set('features', e.target.value)} placeholder={'Air conditioning\nSecure bike storage'} /></label>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Photos and floor plans</h2>
        {images.length > 0 && (
          <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((img, i) => (
              <li key={img.id} className="overflow-hidden rounded-lg border border-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt="" className="aspect-[4/3] w-full object-cover" />
                <div className="flex items-center justify-between gap-1 p-1.5 text-xs">
                  {i === 0 ? <span className="font-semibold text-emerald-700">Main photo</span> : <button type="button" onClick={() => makeMain(img.id)} className="font-medium text-teal-700 hover:underline">Make main</button>}
                  <button type="button" onClick={() => removeImage(img)} className="font-medium text-red-600 hover:underline">Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 20))} className="text-sm" />
        <p className="mt-1 text-xs text-slate-500">Up to 20 images. The first is the main photo.{files.length ? ` ${files.length} selected.` : ''}</p>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className="rounded-lg bg-[#124E50] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : editing ? 'Save changes' : 'Add listing'}</button>
        <Link href="/dashboard/listings" className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700">Cancel</Link>
        {editing && <Link href={`/commercial/properties/${p.id}`} target="_blank" className="text-sm font-medium text-teal-700 hover:underline">View live listing</Link>}
        {editing && <button type="button" onClick={remove} disabled={busy} className="ml-auto rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">Delete listing</button>}
      </div>
    </form>
  );
}
