'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { AgencyLogo } from '@/components/agents/agency-logo';

type Info = { address: string; property_id: string; agency: string; logo: string | null; starts_at: string; ends_at: string; open: boolean };

export const SITUATIONS = [
  { v: 'just_looking', l: 'Just looking' },
  { v: 'first_home', l: 'Buying my first home' },
  { v: 'mortgage_agreed', l: 'Buying, mortgage agreed' },
  { v: 'selling_first', l: 'Buying, selling my home first' },
  { v: 'cash', l: 'Buying with cash' },
  { v: 'investor', l: 'Investor' },
] as const;

const field = 'block w-full rounded-md border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 outline-none focus:ring-2 focus:ring-teal-600';
const isContact = (v: string) => /^\S+@\S+\.\S+$/.test(v) || v.replace(/[^\d]/g, '').length >= 9;

/** What a visitor sees after scanning the sign at the door. */
export function OpenHouseSignIn({ code }: { code: string }) {
  const [info, setInfo] = useState<Info | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [sit, setSit] = useState('');
  const [ok, setOk] = useState(false);
  const [brochure, setBrochure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    createSupabaseBrowserClient().rpc('open_house_info', { p_code: code }).then(({ data }) => setInfo((data as Info) || null));
  }, [code]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (new FormData(e.currentTarget).get('website')) return setDone(true);
    setErr('');
    if (name.trim().length < 2) return setErr('Please enter your name.');
    if (!isContact(contact.trim())) return setErr('Please enter a mobile number or an email address.');
    setBusy(true);
    const { data, error } = await createSupabaseBrowserClient().rpc('open_house_checkin', {
      p_code: code, p_name: name.trim(), p_contact: contact.trim(), p_situation: sit, p_contact_ok: ok, p_brochure_ok: brochure,
    });
    setBusy(false);
    if (error || data !== true) return setErr('Sorry, that did not go through. Please tell the agent.');
    setDone(true);
  };

  const shell = (children: React.ReactNode) => (
    <main className="mx-auto min-h-screen max-w-md bg-white px-5 py-8 text-slate-900">{children}</main>
  );
  if (info === undefined) return shell(<div className="h-40 animate-pulse rounded-lg bg-slate-100" />);
  if (!info) return shell(<><h1 className="text-xl font-bold">We could not find this open house</h1><p className="mt-2 text-sm text-slate-600">Check the sign again, or ask the agent to help you.</p></>);

  if (done) {
    return shell(
      <>
        <AgencyLogo name={info.agency} logo={info.logo} size={44} />
        <h1 className="mt-4 text-2xl font-bold">Thank you, you are signed in.</h1>
        <p className="mt-2 text-slate-600">Enjoy looking around {info.address}.</p>
        {brochure && <p className="mt-4 text-sm text-slate-700">Here is the listing with the brochure and floorplan:</p>}
        <Link href={`/properties/${info.property_id}`} className="mt-3 block rounded-md bg-[#124E50] px-4 py-3 text-center font-semibold text-white">{brochure ? 'Open the listing, brochure and floorplan' : 'See the full listing'}</Link>
      </>,
    );
  }

  if (!info.open) {
    return shell(<><AgencyLogo name={info.agency} logo={info.logo} size={44} /><h1 className="mt-4 text-xl font-bold">Sign-in is not open right now</h1><p className="mt-2 text-sm text-slate-600">Sign-in for {info.address} opens shortly before the open house starts. Ask the agent if you are not sure.</p></>);
  }

  return shell(
    <form onSubmit={submit}>
      <AgencyLogo name={info.agency} logo={info.logo} size={44} />
      <h1 className="mt-4 text-[22px] font-bold leading-tight tracking-tight">Sign in at {info.address}</h1>
      <p className="mb-5 mt-1 text-sm text-slate-500">Open house with {info.agency}</p>
      <label className="mb-3 block text-xs font-medium text-slate-500">Name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" className={`${field} mt-1`} /></label>
      <label className="mb-3 block text-xs font-medium text-slate-500">Mobile or email<input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={200} autoComplete="email" inputMode="email" className={`${field} mt-1`} /></label>
      <label className="mb-4 block text-xs font-medium text-slate-500">Your situation (optional)
        <select value={sit} onChange={(e) => setSit(e.target.value)} className={`${field} mt-1`}><option value="">Choose one</option>{SITUATIONS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}</select>
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <label className="mb-2 flex items-start gap-2.5 text-[13px] leading-snug text-slate-700"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#124E50]" />{info.agency} may contact me about this home and similar homes.</label>
      <label className="mb-1 flex items-start gap-2.5 text-[13px] leading-snug text-slate-700"><input type="checkbox" checked={brochure} onChange={(e) => setBrochure(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#124E50]" />Show me the brochure and floorplan after I sign in.</label>
      {err && <p className="mt-3 text-sm text-red-700">{err}</p>}
      <button disabled={busy} className="mt-4 w-full rounded-md bg-[#124E50] px-4 py-3.5 text-base font-bold text-white disabled:opacity-60">{busy ? 'Signing in…' : 'Sign in'}</button>
      <p className="mt-3 text-[11px] leading-snug text-slate-500">Your details go to {info.agency} only. If you leave the first box clear, they will not contact you. They are deleted after 30 days. See the <Link href="/privacy" className="underline">privacy notice</Link>.</p>
    </form>,
  );
}
