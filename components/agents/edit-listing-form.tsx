'use client';

import { bumpPublicData } from '@/lib/revalidate';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { deleteImage, uploadImage } from '@/lib/upload';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { draftDescription } from '@/lib/draft-description';

const TYPES = ['detached', 'semi-detached', 'terraced', 'flat', 'bungalow', 'maisonette', 'land', 'commercial'];
type Img = { id: string; url: string; position: number };
const s = (v: unknown) => (v == null ? '' : String(v));

const toLocal = (iso: string) => { const d = new Date(iso); const pad = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };

export function EditListingForm({ property: p, images: initialImages, agencyId, profiles = [] }: { property: any; images: Img[]; agencyId: string; profiles?: { id: string; full_name: string }[] }) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const [f, setF] = useState({
    status: s(p.status) || 'available', title: s(p.title), description: s(p.description), price: s(p.price), price_qualifier: s(p.price_qualifier),
    property_type: s(p.property_type) || 'detached', bedrooms: s(p.bedrooms), bathrooms: s(p.bathrooms), reception_rooms: s(p.reception_rooms), floor_area_sqm: s(p.floor_area_sqm),
    address_line_1: s(p.address_line_1), town: s(p.town), county: s(p.county), postcode: s(p.postcode), tenure: s(p.tenure), epc_rating: s(p.epc_rating),
    council_tax_band: s(p.council_tax_band), features: Array.isArray(p.features) ? p.features.join('\n') : '', chain_free: !!p.chain_free, new_home: !!p.new_home,
    negotiator_id: s(p.negotiator_id), lease_years: s(p.lease_years), ground_rent_pa: s(p.ground_rent_pa), service_charge_pa: s(p.service_charge_pa),
    open_house_start: p.open_house_start ? toLocal(p.open_house_start) : '', open_house_end: p.open_house_end ? toLocal(p.open_house_end) : '',
  });
  const [images, setImages] = useState(initialImages);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const set = (k: string, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  const num = (v: string) => (v === '' ? null : Number(v));
  const isRent = p.listing_type === 'rent';

  const makeMain = async (id: string) => {
    const lowest = Math.min(...images.map((i) => i.position));
    await sb.from('property_images').update({ is_primary: false }).eq('property_id', p.id);
    const { error } = await sb.from('property_images').update({ position: lowest - 1, is_primary: true }).eq('id', id);
    if (error) return setMsg({ ok: false, text: 'Could not change the main photo.' });
    setImages((list) => list.map((i) => (i.id === id ? { ...i, position: lowest - 1 } : i)).sort((a, b) => a.position - b.position));
  };
  const removeImage = async (img: Img) => {
    if (!window.confirm('Remove this photo?')) return;
    const { error } = await sb.from('property_images').delete().eq('id', img.id);
    if (error) return setMsg({ ok: false, text: 'Could not remove that photo.' });
    await deleteImage(img.url);
    setImages((list) => list.filter((i) => i.id !== img.id));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const pc = f.postcode.trim().toUpperCase();
      let lat = p.latitude, lng = p.longitude;
      if (pc && pc !== (p.postcode || '').toUpperCase()) {
        try {
          const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(pc.replace(/\s+/g, ''))}`);
          if (r.ok) { const j = await r.json(); lat = j.result?.latitude ?? null; lng = j.result?.longitude ?? null; }
        } catch {}
      }
      const newPrice = num(f.price);
      const patch: Record<string, unknown> = {
        status: f.status, withdrawn_at: f.status === 'withdrawn' ? new Date().toISOString() : null,
        title: f.title.trim(), description: f.description.trim() || null, price: newPrice, price_qualifier: f.price_qualifier || null,
        property_type: f.property_type, bedrooms: num(f.bedrooms), bathrooms: num(f.bathrooms), reception_rooms: num(f.reception_rooms), floor_area_sqm: num(f.floor_area_sqm),
        address_line_1: f.address_line_1.trim(), town: f.town.trim() || null, county: f.county.trim() || null, postcode: pc || null, latitude: lat, longitude: lng,
        tenure: f.tenure || null, chain_free: f.chain_free, new_home: f.new_home, epc_rating: f.epc_rating || null, council_tax_band: f.council_tax_band || null,
        negotiator_id: f.negotiator_id || null,
        lease_years: f.tenure === 'leasehold' ? num(f.lease_years) : null, ground_rent_pa: f.tenure === 'leasehold' ? num(f.ground_rent_pa) : null, service_charge_pa: f.tenure === 'leasehold' ? num(f.service_charge_pa) : null,
        open_house_start: f.open_house_start ? new Date(f.open_house_start).toISOString() : null, open_house_end: f.open_house_end ? new Date(f.open_house_end).toISOString() : null,
        features: String(f.features).split('\n').map((x: string) => x.trim()).filter(Boolean), updated_at: new Date().toISOString(),
      };
      // Keep an honest price history: a drop records the old price, a rise clears it.
      if (newPrice != null && p.price != null && newPrice < p.price) { patch.previous_price = p.price; patch.reduced_at = new Date().toISOString(); }
      else if (newPrice != null && p.price != null && newPrice > p.price) { patch.previous_price = null; patch.reduced_at = null; }
      const { error } = await sb.from('properties').update(patch).eq('id', p.id).eq('agency_id', agencyId);
      if (error) throw new Error(error.message);

      let pos = images.length ? Math.max(...images.map((i) => i.position)) + 1 : 0;
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const url = await uploadImage(file, `${agencyId}/${p.id}`);
        await sb.from('property_images').insert({ property_id: p.id, url, position: pos++, is_primary: images.length === 0 && i === 0 });
      }
      router.push('/dashboard/listings');
      bumpPublicData(); router.refresh();
    } catch (err: any) {
      setMsg({ ok: false, text: err.message || 'Something went wrong' });
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this listing permanently? This cannot be undone. To keep a record, set the status to Withdrawn instead.')) return;
    setBusy(true);
    const { error } = await sb.from('properties').delete().eq('id', p.id).eq('agency_id', agencyId);
    if (error) { setBusy(false); return setMsg({ ok: false, text: 'Could not delete it, probably because it has enquiries attached. Set the status to Withdrawn instead.' }); }
    router.push('/dashboard/listings');
    bumpPublicData(); router.refresh();
  };

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
  const label = 'block text-xs font-medium text-slate-600';
  return (
    <form onSubmit={save} className="space-y-6">
      {msg && <p className={`rounded-lg px-4 py-3 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}


      {(() => {
        const checks: [string, boolean][] = [
          ['Floor area', !!f.floor_area_sqm], ['EPC rating', !!f.epc_rating], ['Tenure', !!f.tenure], ['Council tax band', !!f.council_tax_band],
          ['5 or more photos', images.length >= 5], ['A floor plan', !!p.floorplan_url], ['A full description', String(f.description).length >= 200],
          ...(f.tenure === 'leasehold' ? ([['Lease length', !!f.lease_years], ['Ground rent', f.ground_rent_pa !== ''], ['Service charge', f.service_charge_pa !== '']] as [string, boolean][]) : []),
        ];
        const done = checks.filter((c) => c[1]).length;
        return (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm font-semibold text-slate-900">Listing completeness: {done} of {checks.length}</p>
            <p className="mt-0.5 text-xs text-slate-500">Buyers can filter to complete listings, so gaps cost you views.</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {checks.map(([l, ok]) => <span key={l} className={`rounded-md px-2 py-1 text-xs font-medium ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{ok ? '✓' : '+'} {l}</span>)}
            </div>
          </div>
        );
      })()}

      <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">Status and price</h2>
        <label className={label}>Status<select className={input} value={f.status} onChange={(e) => set('status', e.target.value)}><option value="available">Available</option><option value="under_offer">Under offer</option><option value={isRent ? 'let' : 'sold'}>{isRent ? 'Let' : 'Sold'}</option><option value="withdrawn">Withdrawn (hidden)</option></select></label>
        <label className={label}>{isRent ? 'Rent (£ per month)' : 'Price (£)'}<input required type="number" min={0} className={input} value={f.price} onChange={(e) => set('price', e.target.value)} /></label>
        <label className={label}>Price qualifier<select className={input} value={f.price_qualifier} onChange={(e) => set('price_qualifier', e.target.value)}><option value="">None</option><option>Guide price</option><option>Offers over</option><option>Offers in region of</option><option>Fixed price</option></select></label>
        <p className="self-end text-xs text-slate-500">Lowering the price shows buyers a &ldquo;reduced&rdquo; badge with the old price.</p>
      </section>

      <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">The basics</h2>
        <label className={`${label} sm:col-span-2`}>Headline<input required className={input} maxLength={140} value={f.title} onChange={(e) => set('title', e.target.value)} /></label>
        <label className={label}>Property type<select className={input} value={f.property_type} onChange={(e) => set('property_type', e.target.value)}>{TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
        <label className={label}>Bedrooms<input type="number" min={0} className={input} value={f.bedrooms} onChange={(e) => set('bedrooms', e.target.value)} /></label>
        <label className={label}>Bathrooms<input type="number" min={0} className={input} value={f.bathrooms} onChange={(e) => set('bathrooms', e.target.value)} /></label>
        <label className={label}>Reception rooms<input type="number" min={0} className={input} value={f.reception_rooms} onChange={(e) => set('reception_rooms', e.target.value)} /></label>
        <label className={label}>Floor area (sqm)<input type="number" min={0} className={input} value={f.floor_area_sqm} onChange={(e) => set('floor_area_sqm', e.target.value)} /></label>
      </section>

      <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">Address</h2>
        <label className={`${label} sm:col-span-2`}>Address line 1<input required className={input} value={f.address_line_1} onChange={(e) => set('address_line_1', e.target.value)} /></label>
        <label className={label}>Town / city<input required className={input} value={f.town} onChange={(e) => set('town', e.target.value)} /></label>
        <label className={label}>County<input className={input} value={f.county} onChange={(e) => set('county', e.target.value)} /></label>
        <label className={label}>Postcode<input required className={input} value={f.postcode} onChange={(e) => set('postcode', e.target.value)} /></label>
      </section>

      <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">Details</h2>
        <label className={label}>Tenure<select className={input} value={f.tenure} onChange={(e) => set('tenure', e.target.value)}><option value="">Not stated</option><option value="freehold">Freehold</option><option value="leasehold">Leasehold</option></select></label>
        <label className={label}>EPC rating<select className={input} value={f.epc_rating} onChange={(e) => set('epc_rating', e.target.value)}><option value="">Not stated</option>{['A','B','C','D','E','F','G'].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className={label}>Council tax band<select className={input} value={f.council_tax_band} onChange={(e) => set('council_tax_band', e.target.value)}><option value="">Not stated</option>{['A','B','C','D','E','F','G','H'].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className={label}>Named agent<select className={input} value={f.negotiator_id} onChange={(e) => set('negotiator_id', e.target.value)}><option value="">Not set</option>{profiles.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}</select></label>
        {f.tenure === 'leasehold' && (<>
          <label className={label}>Years left on lease<input type="number" min={0} className={input} value={f.lease_years} onChange={(e) => set('lease_years', e.target.value)} /></label>
          <label className={label}>Ground rent (£ a year)<input type="number" min={0} className={input} value={f.ground_rent_pa} onChange={(e) => set('ground_rent_pa', e.target.value)} /></label>
          <label className={label}>Service charge (£ a year)<input type="number" min={0} className={input} value={f.service_charge_pa} onChange={(e) => set('service_charge_pa', e.target.value)} /></label>
        </>)}
        <label className={label}>Open house starts<input type="datetime-local" className={input} value={f.open_house_start} onChange={(e) => set('open_house_start', e.target.value)} /></label>
        <label className={label}>Open house ends<input type="datetime-local" className={input} value={f.open_house_end} onChange={(e) => set('open_house_end', e.target.value)} /></label>
        <div className="flex items-end gap-5 text-sm text-slate-700">
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-teal-700" checked={f.chain_free} onChange={(e) => set('chain_free', e.target.checked)} /> Chain free</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-teal-700" checked={f.new_home} onChange={(e) => set('new_home', e.target.checked)} /> New home</label>
        </div>
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between">
            <span className={label}>Description</span>
            <button type="button" onClick={() => { if (!f.description.trim() || window.confirm('Replace the current description with a draft built from the details above? You can edit it afterwards.')) set('description', draftDescription(f, isRent)); }} className="text-xs font-semibold text-teal-700 hover:underline">Draft from the details</button>
          </div>
          <textarea rows={6} className={`${input} mt-1`} value={f.description} onChange={(e) => set('description', e.target.value)} />
          <p className="mt-1 text-xs text-slate-500">The draft only uses facts you have entered. Add what makes the home special in your own words.</p>
        </div>
        <label className={`${label} sm:col-span-2`}>Key features (one per line)<textarea rows={4} className={input} value={f.features} onChange={(e) => set('features', e.target.value)} /></label>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Photos</h2>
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
        <p className="mt-1 text-xs text-slate-500">Add more photos. They are added after the existing ones.{files.length ? ` ${files.length} selected.` : ''}</p>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className="rounded-lg bg-[#124E50] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save changes'}</button>
        <Link href="/dashboard/listings" className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700">Cancel</Link>
        <Link href={`/properties/${p.id}`} target="_blank" className="text-sm font-medium text-teal-700 hover:underline">View live listing</Link>
        <button type="button" onClick={remove} disabled={busy} className="ml-auto rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">Delete listing</button>
      </div>
    </form>
  );
}
