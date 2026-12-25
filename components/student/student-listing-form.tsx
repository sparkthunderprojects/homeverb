'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { bumpPublicData } from '@/lib/revalidate';
import { deleteImage, uploadImage } from '@/lib/upload';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { ROOM_TYPES, STUDENT_MODES } from '@/lib/student';

type Img = { id: string; url: string; position: number };
type RoomRow = { key: string; label: string; room_type: string; rent_pw: string; units: string; units_available: string; ensuite: boolean; bills: '' | 'yes' | 'no'; available_from: string };
const s = (v: unknown) => (v == null ? '' : String(v));
const num = (v: string) => (v === '' ? null : Number(v));
const TYPES = ['terraced', 'semi-detached', 'detached', 'flat', 'maisonette', 'bungalow'];
const newRoom = (): RoomRow => ({ key: Math.random().toString(36).slice(2), label: '', room_type: 'double', rent_pw: '', units: '1', units_available: '1', ensuite: false, bills: '', available_from: '' });

/** One form for student listings: whole homes, individual rooms, and purpose-built halls. Rooms are saved to property_rooms. */
export function StudentListingForm({ agencyId, pbsaEnabled, property: p, rooms: initialRooms = [], images: initialImages = [] }: { agencyId: string; pbsaEnabled: boolean; property?: any; rooms?: any[]; images?: Img[] }) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const editing = Boolean(p);
  const [f, setF] = useState({
    mode: s(p?.student_mode) || 'whole', status: s(p?.status) || 'available', title: s(p?.title), property_type: s(p?.property_type) || 'terraced',
    bedrooms: s(p?.bedrooms), bathrooms: s(p?.bathrooms), sharers: s(p?.sharers), price: s(p?.price), furnished: s(p?.furnished) || 'furnished',
    available_from: s(p?.available_from), tenancy_months: s(p?.tenancy_months) || '12',
    bills: p?.bills_included === true ? 'yes' : p?.bills_included === false ? 'no' : '', guarantor: p?.guarantor_required === true ? 'yes' : p?.guarantor_required === false ? 'no' : '',
    intl: p?.intl_students_ok === true, epc_rating: s(p?.epc_rating),
    address_line_1: s(p?.address_line_1), town: s(p?.town), county: s(p?.county), postcode: s(p?.postcode), description: s(p?.description),
  });
  const [rooms, setRooms] = useState<RoomRow[]>(initialRooms.length ? initialRooms.map((r) => ({ key: r.id, label: r.label, room_type: r.room_type, rent_pw: s(r.rent_pw), units: s(r.units), units_available: s(r.units_available), ensuite: !!r.ensuite, bills: r.bills_included === true ? 'yes' : r.bills_included === false ? 'no' : '', available_from: s(r.available_from) })) : [newRoom()]);
  const [images, setImages] = useState<Img[]>(initialImages);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dup, setDup] = useState<{ id: string; title: string | null } | null>(null);
  const set = (k: string, v: any) => setF((x) => ({ ...x, [k]: v }));
  const setRoom = (key: string, patch: Partial<RoomRow>) => setRooms((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const roomMode = f.mode === 'rooms' || f.mode === 'pbsa';

  const removeImage = async (img: Img) => {
    if (!window.confirm('Remove this photo?')) return;
    const { error: e } = await sb.from('property_images').delete().eq('id', img.id);
    if (e) return setError('Could not remove that photo.');
    await deleteImage(img.url);
    setImages((l) => l.filter((i) => i.id !== img.id));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setDup(null);
    const roomRows = roomMode ? rooms.filter((r) => r.label.trim() || r.rent_pw) : [];
    if (roomMode) {
      if (!roomRows.length) return setError('Add at least one room with a weekly rent.');
      for (const r of roomRows) {
        const rent = Number(r.rent_pw), units = Number(r.units), free = Number(r.units_available);
        if (!r.label.trim() || !(rent > 0)) return setError('Each room needs a name and a weekly rent above zero.');
        if (!(units >= 1) || !(free >= 0) || free > units) return setError(`"${r.label}": free rooms cannot be more than the number of rooms.`);
      }
    } else if (!(Number(f.price) > 0)) return setError('Add the monthly rent for the whole home.');
    setBusy(true);
    try {
      const pc = f.postcode.trim().toUpperCase();
      if (!editing && pc && f.address_line_1.trim() && f.mode !== 'pbsa') {
        const { data: existing } = await sb.from('properties').select('id,title').ilike('postcode', pc).ilike('address_line_1', f.address_line_1.trim()).eq('market', 'residential').eq('listing_type', 'rent').neq('status', 'withdrawn').limit(1);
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
      // The main search sorts by monthly rent, so rooms and halls store the cheapest free room as a monthly figure.
      const cheapest = roomMode ? Math.min(...roomRows.map((r) => Number(r.rent_pw))) : null;
      const row: Record<string, unknown> = {
        market: 'residential', listing_type: 'rent', student_let: true, student_mode: f.mode,
        title: f.title.trim(), description: f.description.trim() || null, property_type: f.property_type,
        price: roomMode ? Math.round(((cheapest as number) * 52) / 12) : num(f.price), display_price: null,
        bedrooms: num(f.bedrooms), bathrooms: num(f.bathrooms), sharers: num(f.sharers), furnished: f.furnished || null,
        available_from: f.available_from || null, tenancy_months: num(f.tenancy_months),
        bills_included: f.bills === 'yes' ? true : f.bills === 'no' ? false : null, guarantor_required: f.guarantor === 'yes' ? true : f.guarantor === 'no' ? false : null,
        intl_students_ok: f.intl ? true : null, epc_rating: f.epc_rating || null,
        address_line_1: f.address_line_1.trim(), town: f.town.trim() || null, county: f.county.trim() || null, postcode: pc || null, latitude: lat, longitude: lng,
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
      // Replace the rooms: simplest way to keep edits, removals and re-ordering right.
      await sb.from('property_rooms').delete().eq('property_id', id);
      if (roomMode) {
        const { error: re } = await sb.from('property_rooms').insert(roomRows.map((r, i) => ({
          property_id: id, label: r.label.trim(), room_type: r.room_type, rent_pw: Math.round(Number(r.rent_pw)), units: Number(r.units), units_available: Number(r.units_available),
          ensuite: r.ensuite || r.room_type === 'ensuite', bills_included: r.bills === 'yes' ? true : r.bills === 'no' ? false : null, available_from: r.available_from || null, sort: i,
        })));
        if (re) throw new Error(re.message);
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

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
  const label = 'block text-xs font-medium text-slate-600';
  const card = 'grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2';
  const modes = STUDENT_MODES.filter((m) => m.value !== 'pbsa' || pbsaEnabled || f.mode === 'pbsa');
  return (
    <form onSubmit={submit} className="space-y-6">
      {dup && <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">This address is already on Homeverb: <Link className="font-semibold underline" href={`/properties/${dup.id}`} target="_blank">{dup.title || 'view listing'}</Link>. Check it before adding a duplicate.</div>}
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className={card}>
        <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">What are you letting?</h2>
        <label className={label}>Type<select disabled={editing} className={input} value={f.mode} onChange={(e) => set('mode', e.target.value)}>{modes.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select></label>
        {editing && <label className={label}>Status<select className={input} value={f.status} onChange={(e) => set('status', e.target.value)}><option value="available">Available</option><option value="let">Let</option><option value="withdrawn">Withdrawn</option></select></label>}
        <label className={`${label} sm:col-span-2`}>Headline<input required className={input} maxLength={140} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder={f.mode === 'pbsa' ? 'Riverside Court student apartments' : f.mode === 'rooms' ? 'Rooms in a 5-bed student house, Hyde Park' : '3-bed student house, Headingley'} /></label>
        <label className={label}>Property type<select className={input} value={f.property_type} onChange={(e) => set('property_type', e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className={label}>Bedrooms<input type="number" min={0} className={input} value={f.bedrooms} onChange={(e) => set('bedrooms', e.target.value)} /></label>
        <label className={label}>Bathrooms<input type="number" min={0} className={input} value={f.bathrooms} onChange={(e) => set('bathrooms', e.target.value)} /></label>
        <label className={label}>Number of sharers<input type="number" min={1} className={input} value={f.sharers} onChange={(e) => set('sharers', e.target.value)} placeholder="Defaults to bedrooms" /></label>
        {!roomMode && <label className={`${label} sm:col-span-2`}>Rent for the whole home (£ per month)<input required type="number" min={1} className={input} value={f.price} onChange={(e) => set('price', e.target.value)} /></label>}
      </section>

      {roomMode && (
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">{f.mode === 'pbsa' ? 'Room types' : 'Rooms'} <span className="font-normal text-slate-500">· rent is per person, per week</span></h2>
          {rooms.map((r) => (
            <div key={r.key} className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-6">
              <label className={`${label} sm:col-span-2`}>Name<input className={input} value={r.label} onChange={(e) => setRoom(r.key, { label: e.target.value })} placeholder={f.mode === 'pbsa' ? 'En-suite studio' : 'Room 1, double'} /></label>
              <label className={label}>Kind<select className={input} value={r.room_type} onChange={(e) => setRoom(r.key, { room_type: e.target.value })}>{ROOM_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
              <label className={label}>Rent £ pw<input type="number" min={1} className={input} value={r.rent_pw} onChange={(e) => setRoom(r.key, { rent_pw: e.target.value })} /></label>
              <label className={label}>How many<input type="number" min={1} className={input} value={r.units} onChange={(e) => setRoom(r.key, { units: e.target.value, units_available: r.units_available === r.units ? e.target.value : r.units_available })} /></label>
              <label className={label}>Free now<input type="number" min={0} className={input} value={r.units_available} onChange={(e) => setRoom(r.key, { units_available: e.target.value })} /></label>
              <label className={label}>Bills<select className={input} value={r.bills} onChange={(e) => setRoom(r.key, { bills: e.target.value as RoomRow['bills'] })}><option value="">Same as listing</option><option value="yes">Included</option><option value="no">Not included</option></select></label>
              <label className={label}>Available from<input type="date" className={input} value={r.available_from} onChange={(e) => setRoom(r.key, { available_from: e.target.value })} /></label>
              <label className="flex items-center gap-2 pt-5 text-sm text-slate-700"><input type="checkbox" className="accent-teal-700" checked={r.ensuite} onChange={(e) => setRoom(r.key, { ensuite: e.target.checked })} />En-suite</label>
              <div className="flex items-end sm:col-span-2 sm:justify-end">{rooms.length > 1 && <button type="button" onClick={() => setRooms((l) => l.filter((x) => x.key !== r.key))} className="text-xs font-semibold text-red-600 hover:underline">Remove</button>}</div>
            </div>
          ))}
          <button type="button" onClick={() => setRooms((l) => [...l, newRoom()])} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">+ Add another {f.mode === 'pbsa' ? 'room type' : 'room'}</button>
        </section>
      )}

      <section className={card}>
        <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">Tenancy and what students ask about</h2>
        <label className={label}>Available from<input type="date" className={input} value={f.available_from} onChange={(e) => set('available_from', e.target.value)} /></label>
        <label className={label}>Tenancy length (months)<input type="number" min={1} max={60} className={input} value={f.tenancy_months} onChange={(e) => set('tenancy_months', e.target.value)} /></label>
        <label className={label}>Bills<select className={input} value={f.bills} onChange={(e) => set('bills', e.target.value)}><option value="">Not stated</option><option value="yes">Included</option><option value="no">Not included</option></select></label>
        <label className={label}>Guarantor<select className={input} value={f.guarantor} onChange={(e) => set('guarantor', e.target.value)}><option value="">Not stated</option><option value="no">Not needed</option><option value="yes">Needed</option></select></label>
        <label className={label}>Furnished<select className={input} value={f.furnished} onChange={(e) => set('furnished', e.target.value)}><option value="furnished">Furnished</option><option value="part-furnished">Part furnished</option><option value="unfurnished">Unfurnished</option></select></label>
        <label className={label}>EPC rating<select className={input} value={f.epc_rating} onChange={(e) => set('epc_rating', e.target.value)}><option value="">Not stated</option>{['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2"><input type="checkbox" className="accent-teal-700" checked={f.intl} onChange={(e) => set('intl', e.target.checked)} />International students welcome</label>
      </section>

      <section className={card}>
        <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">Address</h2>
        <label className={`${label} sm:col-span-2`}>Address line 1<input required className={input} value={f.address_line_1} onChange={(e) => set('address_line_1', e.target.value)} /></label>
        <label className={label}>Town / city<input required className={input} value={f.town} onChange={(e) => set('town', e.target.value)} /></label>
        <label className={label}>County<input className={input} value={f.county} onChange={(e) => set('county', e.target.value)} /></label>
        <label className={label}>Postcode<input required className={input} value={f.postcode} onChange={(e) => set('postcode', e.target.value)} /></label>
        <label className={`${label} sm:col-span-2`}>Description<textarea rows={5} className={input} value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Photos</h2>
        {images.length > 0 && (
          <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((img) => (
              <li key={img.id} className="overflow-hidden rounded-lg border border-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt="" className="aspect-[4/3] w-full object-cover" />
                <div className="p-1.5 text-right text-xs"><button type="button" onClick={() => removeImage(img)} className="font-medium text-red-600 hover:underline">Remove</button></div>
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
        {editing && <Link href={`/properties/${p.id}`} target="_blank" className="text-sm font-medium text-teal-700 hover:underline">View live listing</Link>}
      </div>
    </form>
  );
}
