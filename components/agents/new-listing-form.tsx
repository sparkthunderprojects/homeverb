'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

const TYPES = ['detached', 'semi-detached', 'terraced', 'flat', 'bungalow', 'maisonette', 'land', 'commercial'];

export function NewListingForm({ agencyId, profiles = [] }: { agencyId: string; profiles?: { id: string; full_name: string }[] }) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const [f, setF] = useState({
    listing_type: 'sale', title: '', price: '', price_qualifier: '', property_type: 'detached', bedrooms: '', bathrooms: '',
    reception_rooms: '', floor_area_sqm: '', address_line_1: '', town: '', county: '', postcode: '', tenure: '', description: '',
    features: '', chain_free: false, new_home: false, epc_rating: '', council_tax_band: '',
    negotiator_id: '', lease_years: '', ground_rent_pa: '', service_charge_pa: '', open_house_start: '', open_house_end: '',
  });
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dup, setDup] = useState<{ id: string; title: string | null } | null>(null);

  const set = (k: string, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const num = (v: string) => (v === '' ? null : Number(v));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setDup(null);
    setBusy(true);
    try {
      // is it already on the site?
      const pc = f.postcode.trim().toUpperCase();
      if (pc && f.address_line_1.trim()) {
        const { data: existing } = await sb.from('properties').select('id,title').ilike('postcode', pc).ilike('address_line_1', f.address_line_1.trim()).neq('status', 'withdrawn').limit(1);
        if (existing?.length) {
          setDup(existing[0]);
          setBusy(false);
          return;
        }
      }
      // locate on the map
      let lat: number | null = null, lng: number | null = null;
      if (pc) {
        try {
          const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(pc.replace(/\s+/g, ''))}`);
          if (r.ok) {
            const j = await r.json();
            lat = j.result?.latitude ?? null;
            lng = j.result?.longitude ?? null;
          }
        } catch {}
      }
      const { data: prop, error: pe } = await sb.from('properties').insert({
        agency_id: agencyId,
        listing_type: f.listing_type,
        status: 'available',
        title: f.title.trim(),
        description: f.description.trim() || null,
        price: num(f.price),
        price_qualifier: f.price_qualifier || null,
        property_type: f.property_type,
        bedrooms: num(f.bedrooms), bathrooms: num(f.bathrooms), reception_rooms: num(f.reception_rooms), floor_area_sqm: num(f.floor_area_sqm),
        address_line_1: f.address_line_1.trim(), town: f.town.trim() || null, county: f.county.trim() || null, postcode: pc || null,
        latitude: lat, longitude: lng,
        tenure: f.tenure || null, chain_free: f.chain_free, new_home: f.new_home,
        epc_rating: f.epc_rating || null, council_tax_band: f.council_tax_band || null,
        negotiator_id: f.negotiator_id || null,
        lease_years: f.tenure === 'leasehold' ? num(f.lease_years) : null, ground_rent_pa: f.tenure === 'leasehold' ? num(f.ground_rent_pa) : null, service_charge_pa: f.tenure === 'leasehold' ? num(f.service_charge_pa) : null,
        open_house_start: f.open_house_start ? new Date(f.open_house_start).toISOString() : null, open_house_end: f.open_house_end ? new Date(f.open_house_end).toISOString() : null,
        features: f.features.split('\n').map((s) => s.trim()).filter(Boolean),
      }).select('id').single();
      if (pe || !prop) throw new Error(pe?.message || 'Could not create the listing');

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
        const path = `${agencyId}/${prop.id}/${Date.now()}-${i}.${ext}`;
        const { error: ue } = await sb.storage.from('homeverb-listings').upload(path, file, { contentType: file.type });
        if (ue) throw new Error(`Photo upload failed: ${ue.message}`);
        const { data: pub } = sb.storage.from('homeverb-listings').getPublicUrl(path);
        await sb.from('property_images').insert({ property_id: prop.id, url: pub.publicUrl, position: i, is_primary: i === 0 });
      }
      router.push('/dashboard/listings');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
      setBusy(false);
    }
  };

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
  const label = 'block text-xs font-medium text-slate-600';
  return (
    <form onSubmit={submit} className="space-y-6">
      {dup && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          This address is already on Homeverb: <Link className="font-semibold underline" href={`/properties/${dup.id}`} target="_blank">{dup.title || 'view listing'}</Link>. Check it before adding a duplicate.
        </div>
      )}
      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">The basics</h2>
        <label className={label}>For<select className={input} value={f.listing_type} onChange={(e) => set('listing_type', e.target.value)}><option value="sale">Sale</option><option value="rent">Rent</option></select></label>
        <label className={label}>Property type<select className={input} value={f.property_type} onChange={(e) => set('property_type', e.target.value)}>{TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
        <label className={`${label} sm:col-span-2`}>Headline<input required className={input} maxLength={140} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Three bedroom semi with a garden" /></label>
        <label className={label}>{f.listing_type === 'rent' ? 'Rent (£ per month)' : 'Price (£)'}<input required type="number" min={0} className={input} value={f.price} onChange={(e) => set('price', e.target.value)} /></label>
        <label className={label}>Price qualifier<select className={input} value={f.price_qualifier} onChange={(e) => set('price_qualifier', e.target.value)}><option value="">None</option><option>Guide price</option><option>Offers over</option><option>Offers in region of</option><option>Fixed price</option></select></label>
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
        <label className={`${label} sm:col-span-2`}>Description<textarea rows={6} className={input} value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
        <label className={`${label} sm:col-span-2`}>Key features (one per line)<textarea rows={4} className={input} value={f.features} onChange={(e) => set('features', e.target.value)} placeholder={'Off-street parking\nSouth-facing garden'} /></label>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-2 text-sm font-semibold text-slate-900">Photos</h2>
        <input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 20))} className="text-sm" />
        <p className="mt-1 text-xs text-slate-500">Up to 20 images. The first is the main photo.{files.length ? ` ${files.length} selected.` : ''}</p>
      </section>

      <div className="flex gap-3">
        <button disabled={busy} className="rounded-lg bg-[#124E50] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Publishing…' : 'Add listing'}</button>
        <Link href="/dashboard/listings" className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700">Cancel</Link>
      </div>
    </form>
  );
}
