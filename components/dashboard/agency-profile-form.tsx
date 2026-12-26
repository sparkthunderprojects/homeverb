'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { uploadImage } from '@/lib/upload';
import { bumpPublicData } from '@/lib/revalidate';
import { DAYS, HOW_WE_SELL, MEMBERSHIPS, SERVICES, cleanHours, videoEmbed, type Hours } from '@/lib/agency-profile';

const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';
const s = (v: unknown) => (v == null ? '' : String(v));
const list = (v: string) => v.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 30);

export function AgencyProfileForm({ agent, listings }: { agent: any; listings: { id: string; label: string }[] }) {
  const router = useRouter();
  const [f, setF] = useState({
    tagline: s(agent.tagline), about: s(agent.about), phone: s(agent.phone), email: s(agent.email), website: s(agent.website),
    founded_year: s(agent.founded_year), facebook_url: s(agent.facebook_url), instagram_url: s(agent.instagram_url), linkedin_url: s(agent.linkedin_url),
    areas: (agent.areas || []).join(', '), video_url: s(agent.video_url), sales_fee: s(agent.sales_fee), lettings_fee: s(agent.lettings_fee), featured: s(agent.featured_property_id),
  });
  const [how, setHow] = useState<string[]>(agent.how_we_sell || []);
  const [gallery, setGallery] = useState<string[]>(agent.gallery || []);
  const [galleryNew, setGalleryNew] = useState<File[]>([]);
  const [services, setServices] = useState<string[]>(agent.services || []);
  const [memberships, setMemberships] = useState<string[]>(agent.memberships || []);
  const [hours, setHours] = useState<Hours>(() => cleanHours(agent.opening_hours));
  const [logo, setLogo] = useState<string>(s(agent.logo_url));
  const [cover, setCover] = useState<string>(s(agent.cover_url));
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const toggle = (arr: string[], set_: (a: string[]) => void, v: string) => set_(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const checks: [string, boolean][] = [
    ['Logo', !!(logo || logoFile)], ['Cover photo', !!(cover || coverFile)], ['A one-line tagline', f.tagline.trim().length > 8],
    ['About your agency (80+ characters)', f.about.trim().length >= 80], ['Services', services.length > 0], ['Areas you cover', list(f.areas).length > 0],
    ['Opening hours', DAYS.some((d) => hours[d.key])], ['Memberships and redress scheme', memberships.length > 0], ['Phone and email', !!(f.phone.trim() && f.email.trim())],
    ['Photos of your office or team', gallery.length + galleryNew.length >= 3], ['How you sell, and your fees', how.length > 0 || !!(f.sales_fee.trim() || f.lettings_fee.trim())],
  ];
  const done = checks.filter(([, ok]) => ok).length;

  const pickImage = (file: File | undefined, setFile: (f: File | null) => void, setUrl: (u: string) => void) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5_000_000) return setMsg({ ok: false, t: 'Choose an image under 5 MB.' });
    setFile(file); setUrl(URL.createObjectURL(file));
  };
  const url = (v: string) => { const t = v.trim(); return t ? (/^https?:\/\//i.test(t) ? t : `https://${t}`) : null; };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null); setBusy(true);
    try {
      let logoUrl = logoFile ? await uploadImage(logoFile, `${agent.id}/brand`) : logo || null;
      let coverUrl = coverFile ? await uploadImage(coverFile, `${agent.id}/brand`) : cover || null;
      const uploaded: string[] = [];
      for (const g of galleryNew) uploaded.push(await uploadImage(g, `${agent.id}/brand`));
      const galleryUrls = [...gallery, ...uploaded].slice(0, 8);
      const yr = Number(f.founded_year);
      const { error } = await createSupabaseBrowserClient().from('agents').update({
        tagline: f.tagline.trim() || null, about: f.about.trim() || null, phone: f.phone.trim() || null, email: f.email.trim() || null,
        website: url(f.website), founded_year: yr >= 1800 && yr <= new Date().getFullYear() ? yr : null,
        facebook_url: url(f.facebook_url), instagram_url: url(f.instagram_url), linkedin_url: url(f.linkedin_url),
        how_we_sell: how, gallery: galleryUrls, video_url: videoEmbed(url(f.video_url)) ? url(f.video_url) : null,
        sales_fee: f.sales_fee.trim() || null, lettings_fee: f.lettings_fee.trim() || null, featured_property_id: f.featured || null,
        services, memberships, areas: list(f.areas), opening_hours: hours, logo_url: logoUrl, cover_url: coverUrl,
      }).eq('id', agent.id);
      if (error) throw new Error('Could not save. Please try again.');
      setLogoFile(null); setCoverFile(null); setGallery(galleryUrls); setGalleryNew([]);
      bumpPublicData();
      setMsg({ ok: true, t: 'Saved. Your public page is updated.' });
      router.refresh();
    } catch (err: any) { setMsg({ ok: false, t: err?.message || 'Could not save.' }); }
    setBusy(false);
  };

  const sec = 'border-t pt-6 ag-rule';
  const h = 'ag-display mb-3 text-xl font-semibold text-slate-900';
  const lab = 'block text-sm font-medium text-slate-700';
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-sm ${on ? 'border-[color:var(--ag-action)] bg-[color:var(--ag-action)] text-[color:var(--ag-on-action)]' : 'border-slate-300 text-slate-700'}`;

  return (
    <form onSubmit={save} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="space-y-8">
        <section>
          <h2 className={h}>Brand</h2>
          <div className="grid gap-5 sm:grid-cols-[140px_1fr]">
            <div>
              <p className={lab}>Logo</p>
              <div className="mt-1 flex h-28 w-28 items-center justify-center border bg-white ag-rule">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {logo ? <img src={logo} alt="" className="max-h-full max-w-full object-contain p-2" /> : <span className="px-2 text-center text-xs text-slate-400">No logo yet</span>}
              </div>
              <input type="file" accept="image/*" aria-label="Upload logo" onChange={(e) => pickImage(e.target.files?.[0], setLogoFile, setLogo)} className="mt-2 w-full text-xs" />
            </div>
            <div>
              <p className={lab}>Cover photo</p>
              <div className="mt-1 aspect-[16/5] w-full overflow-hidden border bg-slate-100 ag-rule">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {cover ? <img src={cover} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-xs text-slate-400">No cover photo yet</span>}
              </div>
              <input type="file" accept="image/*" aria-label="Upload cover photo" onChange={(e) => pickImage(e.target.files?.[0], setCoverFile, setCover)} className="mt-2 w-full text-xs" />
              <p className="mt-1 text-xs text-slate-500">Wide photos of your office front or a local street work best. Shown across the top of your page.</p>
            </div>
          </div>
        </section>

        <section className={sec}>
          <h2 className={h}>About you</h2>
          <label className={lab}>Tagline<input value={f.tagline} onChange={(e) => set('tagline', e.target.value)} maxLength={120} placeholder="Independent estate agents in Chelsea since 1998" className={`${field} mt-1`} /></label>
          <label className={`${lab} mt-4`}>About your agency<textarea value={f.about} onChange={(e) => set('about', e.target.value)} rows={7} maxLength={3000} className={`${field} mt-1`} placeholder="Who you are, who you help, and what sellers and landlords can expect from you." /></label>
          <p className="mt-1 text-xs text-slate-500">{f.about.length} of 3,000 characters. Plain paragraphs. Leave a blank line between them.</p>
          <label className={`${lab} mt-4 block max-w-[160px]`}>Year founded<input value={f.founded_year} onChange={(e) => set('founded_year', e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="1998" className={`${field} mt-1`} /></label>
        </section>

        <section className={sec}>
          <h2 className={h}>What you do</h2>
          <p className={lab}>Services</p>
          <div className="mt-2 flex flex-wrap gap-2">{SERVICES.map((x) => <button key={x} type="button" aria-pressed={services.includes(x)} onClick={() => toggle(services, setServices, x)} className={chip(services.includes(x))}>{x}</button>)}</div>
          <label className={`${lab} mt-5`}>Areas you cover<input value={f.areas} onChange={(e) => set('areas', e.target.value)} placeholder="Chelsea, Fulham, Kensington, SW3, SW10" className={`${field} mt-1`} /></label>
          <p className="mt-1 text-xs text-slate-500">Separate with commas. Towns, districts or postcode areas.</p>
          <p className={`${lab} mt-5`}>Memberships and protection</p>
          <div className="mt-2 flex flex-wrap gap-2">{MEMBERSHIPS.map((x) => <button key={x} type="button" aria-pressed={memberships.includes(x)} onClick={() => toggle(memberships, setMemberships, x)} className={chip(memberships.includes(x))}>{x}</button>)}</div>
          <p className="mt-1 text-xs text-slate-500">Only tick what is true. Sellers and landlords look for these.</p>
        </section>

        <section className={sec}>
          <h2 className={h}>Photos and video</h2>
          <p className={lab}>Office and team photos</p>
          <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {gallery.map((g) => (
              <li key={g} className="relative aspect-[4/3] overflow-hidden border bg-slate-100 ag-rule">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g} alt="" className="h-full w-full object-cover" />
                <button type="button" onClick={() => setGallery((x) => x.filter((y) => y !== g))} className="absolute right-1 top-1 bg-black/70 px-1.5 py-0.5 text-xs text-white">Remove</button>
              </li>
            ))}
            {galleryNew.map((g, i) => (
              <li key={i} className="relative flex aspect-[4/3] items-center justify-center border bg-slate-100 p-1 text-center text-xs text-slate-600 ag-rule">
                {g.name}
                <button type="button" onClick={() => setGalleryNew((x) => x.filter((_, j) => j !== i))} className="absolute right-1 top-1 bg-black/70 px-1.5 py-0.5 text-xs text-white">Remove</button>
              </li>
            ))}
          </ul>
          {gallery.length + galleryNew.length < 8 && (
            <input type="file" accept="image/*" multiple aria-label="Add photos" className="mt-2 w-full text-xs" onChange={(e) => {
              const picked = Array.from(e.target.files || []).filter((x) => x.type.startsWith('image/') && x.size <= 5_000_000);
              setGalleryNew((x) => [...x, ...picked].slice(0, 8 - gallery.length));
              e.target.value = '';
            }} />
          )}
          <p className="mt-1 text-xs text-slate-500">Up to 8 photos, 5 MB each. The first one is shown largest.</p>
          <label className={`${lab} mt-5`}>Introduction video (YouTube or Vimeo link)<input value={f.video_url} onChange={(e) => set('video_url', e.target.value)} placeholder="https://www.youtube.com/watch?v=…" className={`${field} mt-1`} /></label>
          {f.video_url.trim() && !videoEmbed(url(f.video_url)) && <p className="mt-1 text-xs text-red-600">That is not a YouTube or Vimeo link, so it will not be shown.</p>}
        </section>

        <section className={sec}>
          <h2 className={h}>How you sell, and your fees</h2>
          <p className={lab}>What sellers and landlords get</p>
          <div className="mt-2 flex flex-wrap gap-2">{HOW_WE_SELL.map((x) => <button key={x} type="button" aria-pressed={how.includes(x)} onClick={() => toggle(how, setHow, x)} className={chip(how.includes(x))}>{x}</button>)}</div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className={lab}>Fee for selling<input value={f.sales_fee} onChange={(e) => set('sales_fee', e.target.value)} maxLength={120} placeholder="1.2% including VAT, no sale no fee" className={`${field} mt-1`} /></label>
            <label className={lab}>Fee for letting<input value={f.lettings_fee} onChange={(e) => set('lettings_fee', e.target.value)} maxLength={120} placeholder="Full management 10% including VAT" className={`${field} mt-1`} /></label>
          </div>
          <label className={`${lab} mt-5`}>Feature one listing at the top of your page
            <select value={f.featured} onChange={(e) => set('featured', e.target.value)} className={`${field} mt-1`}><option value="">None</option>{listings.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
          </label>
        </section>

        <section className={sec}>
          <h2 className={h}>Opening hours</h2>
          <ul className="space-y-2">
            {DAYS.map(({ key, label }) => {
              const d = hours[key];
              return (
                <li key={key} className="grid grid-cols-[100px_1fr] items-center gap-3 text-sm">
                  <span className="text-slate-700">{label}</span>
                  <span className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-1.5 text-slate-600"><input type="checkbox" checked={!d} onChange={(e) => setHours((h_) => ({ ...h_, [key]: e.target.checked ? null : { open: '09:00', close: '17:30' } }))} /> Closed</label>
                    {d && <>
                      <input type="time" value={d.open} aria-label={`${label} opens`} onChange={(e) => setHours((h_) => ({ ...h_, [key]: { open: e.target.value, close: d.close } }))} className="rounded-[3px] border border-slate-300 bg-white px-2 py-1" />
                      <span className="text-slate-400">to</span>
                      <input type="time" value={d.close} aria-label={`${label} closes`} onChange={(e) => setHours((h_) => ({ ...h_, [key]: { open: d.open, close: e.target.value } }))} className="rounded-[3px] border border-slate-300 bg-white px-2 py-1" />
                    </>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={sec}>
          <h2 className={h}>Contact and social</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={lab}>Phone<input value={f.phone} onChange={(e) => set('phone', e.target.value)} className={`${field} mt-1`} /></label>
            <label className={lab}>Email for enquiries<input type="email" value={f.email} onChange={(e) => set('email', e.target.value)} className={`${field} mt-1`} /></label>
            <label className={`${lab} sm:col-span-2`}>Website<input value={f.website} onChange={(e) => set('website', e.target.value)} placeholder="www.youragency.co.uk" className={`${field} mt-1`} /></label>
            <label className={lab}>Facebook<input value={f.facebook_url} onChange={(e) => set('facebook_url', e.target.value)} className={`${field} mt-1`} /></label>
            <label className={lab}>Instagram<input value={f.instagram_url} onChange={(e) => set('instagram_url', e.target.value)} className={`${field} mt-1`} /></label>
            <label className={lab}>LinkedIn<input value={f.linkedin_url} onChange={(e) => set('linkedin_url', e.target.value)} className={`${field} mt-1`} /></label>
          </div>
        </section>

        <div className="flex items-center gap-4 border-t pt-5 ag-rule">
          <button disabled={busy} className="ag-btn px-5 py-2.5 text-sm disabled:opacity-60">{busy ? 'Saving…' : 'Save profile'}</button>
          {agent.slug && <Link href={`/estate-agents/${agent.slug}`} target="_blank" className="ag-action text-sm underline underline-offset-4">View your public page</Link>}
          {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.t}</p>}
        </div>
      </div>

      <aside className="h-fit lg:sticky lg:top-20">
        <h2 className="ag-display text-xl font-semibold text-slate-900">Profile strength</h2>
        <p className="ag-display mt-2 text-5xl font-semibold text-slate-900">{done}<span className="text-2xl text-slate-400"> of {checks.length}</span></p>
        <ul className="mt-3 divide-y divide-slate-100 text-sm">
          {checks.map(([l, ok]) => <li key={l} className="flex items-baseline justify-between gap-2 py-1.5"><span className={ok ? 'text-slate-500' : 'text-slate-900'}>{l}</span><span className={ok ? 'text-emerald-700' : 'ag-alert'}>{ok ? 'Done' : 'To add'}</span></li>)}
        </ul>
      </aside>
    </form>
  );
}
