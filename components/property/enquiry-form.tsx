'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { MORTGAGES, POSITIONS, TIMEFRAMES, readBuyerProfile, saveBuyerProfile } from '@/lib/buyer-profile';
import { FormNotice } from '@/components/ui/form-notice';

export function EnquiryForm({
  propertyId,
  agencyId,
  agentName,
  agentPhone,
  title,
  bare = false,
  profileId = null,
  listingType = 'sale',
  tenure = null,
  commercial = false,
}: {
  propertyId: string;
  agencyId: string | null;
  agentName: string;
  agentPhone: string | null;
  title: string;
  bare?: boolean;
  profileId?: string | null;
  listingType?: string;
  tenure?: string | null;
  commercial?: boolean;
}) {
  const [kind, setKind] = useState<'enquiry' | 'viewing'>('enquiry');
  const [f, setF] = useState({ name: '', email: '', phone: '', message: '' });
  useEffect(() => {
    const h = (e: Event) => { const m = (e as CustomEvent).detail?.message; if (m) setF((x) => ({ ...x, message: x.message ? `${x.message}\n${m}` : m })); };
    window.addEventListener('hv-prefill-enquiry', h);
    return () => window.removeEventListener('hv-prefill-enquiry', h);
  }, []);
  const [picked, setPicked] = useState<string[]>([]);
  const [about, setAbout] = useState({ position: '', mortgage: '', timeframe: '' });
  const [slots, setSlots] = useState<string[] | null>(null);
  const [slotDay, setSlotDay] = useState('');
  const [slot, setSlot] = useState('');
  useEffect(() => {
    const p = readBuyerProfile();
    setF((x) => ({ ...x, name: x.name || p.name, email: x.email || p.email, phone: x.phone || p.phone }));
    setAbout({ position: p.position, mortgage: p.mortgage, timeframe: p.timeframe });
  }, []);
  // Free viewing times, fetched only when someone opens the viewing tab. Empty when the agent has not set any.
  useEffect(() => {
    if (kind !== 'viewing' || slots !== null) return;
    createSupabaseBrowserClient().rpc('viewing_slots', { p_property: propertyId, p_days: 14 }).then(({ data }) => {
      const list = ((data as { slot: string }[]) || []).map((r) => r.slot);
      setSlots(list);
      if (list.length) setSlotDay(dayKey(list[0]));
    });
  }, [kind, slots, propertyId]);
  const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
  const days = Array.from(new Set((slots || []).map(dayKey)));
  const daySlots = (slots || []).filter((s) => dayKey(s) === slotDay);
  const hasSlots = (slots?.length || 0) > 0;
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('sending');
    saveBuyerProfile({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), ...about });
    if (kind === 'viewing' && hasSlots) {
      if (!slot) { setState('idle'); return; }
      const { error: e2 } = await createSupabaseBrowserClient().rpc('book_viewing', {
        p_property: propertyId, p_slot: slot, p_name: f.name.trim(), p_email: f.email.trim(), p_phone: f.phone.trim(), p_message: f.message.trim(),
        p_position: commercial ? '' : about.position, p_mortgage: commercial ? '' : about.mortgage, p_timeframe: commercial ? '' : about.timeframe,
      });
      if (e2) { if (/slot unavailable/.test(e2.message)) { setSlots(null); setSlot(''); } setState('error'); return; }
      setState('done');
      return;
    }
    const base =
      f.message.trim() ||
      (kind === 'viewing' ? `I'd like to arrange a viewing of ${title}.` : `I'm interested in ${title}. Please send me more details.`);
    const message = picked.length ? `${base}\n\nQuestions:\n${picked.map((q) => `- ${q}`).join('\n')}` : base;
    const { error } = await createSupabaseBrowserClient().from('enquiries').insert({
      property_id: propertyId,
      agency_id: agencyId,
      profile_id: profileId,
      name: f.name.trim(),
      email: f.email.trim(),
      phone: f.phone.trim() || null,
      message,
      kind,
      buyer_position: (!commercial && about.position) || null,
      mortgage_status: (!commercial && about.mortgage) || null,
      move_timeframe: (!commercial && about.timeframe) || null,
    });
    setState(error ? 'error' : 'done');
  };

  const CHIPS = commercial
    ? (listingType === 'rent'
      ? ['What are the lease terms?', 'Is the rent negotiable?', 'What is the service charge?', 'What are the business rates?', 'Is VAT payable?', 'When is it available from?']
      : ['Is the price negotiable?', 'Is it sold with vacant possession?', 'What is the current income?', 'What are the business rates?', 'Is VAT payable?', 'Can I arrange a viewing?'])
    : listingType === 'rent'
    ? ['Are pets allowed?', 'What is the deposit and are there fees?', 'When is it available from?', 'Are bills included?', 'What is the minimum tenancy?', 'Is it furnished?']
    : ['Is the price negotiable?', 'Is there a chain?', 'Have any offers been made?', 'Why are the owners selling?', "What's included in the sale?", 'How old is the boiler?', 'What broadband is available?', ...(tenure === 'leasehold' ? ['What are the ground rent and service charge?', 'How many years are left on the lease?'] : [])];
  const toggle = (q: string) => setPicked((p) => (p.includes(q) ? p.filter((x) => x !== q) : [...p, q]));

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';

  return (
    <div id={bare ? undefined : 'enquire'} className={bare ? '' : 'scroll-mt-24 rounded-xl border border-slate-200 bg-white p-5'}>
      {!bare && <h3 className="text-base font-semibold text-slate-900">Contact {agentName}</h3>}
      {agentPhone && (
        <a href={`tel:${agentPhone}`} className="mt-1 block text-sm font-semibold text-teal-700 hover:underline">{agentPhone}</a>
      )}
      <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-sm font-medium">
        {([['enquiry', 'Request details'], ['viewing', 'Book a viewing']] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setKind(k)} className={`rounded-md px-2 py-1.5 ${kind === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>{l}</button>
        ))}
      </div>
      {state === 'done' ? (
        <div className="mt-4 flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          <Check className="mt-0.5 h-4 w-4 shrink-0" /> Thanks {f.name.split(' ')[0]}. {agentName} has your {kind === 'viewing' ? (slot ? `viewing request for ${new Date(slot).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })}. They will confirm it with you` : 'viewing request') : 'enquiry'}.
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-2.5">
          <input required className={input} placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={120} />
          <input required type="email" className={input} placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={200} />
          <input type="tel" className={input} placeholder="Phone (optional)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} maxLength={40} />
          {kind === 'viewing' && hasSlots && (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-700">Pick a time</p>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {days.slice(0, 14).map((d) => (
                  <button key={d} type="button" onClick={() => { setSlotDay(d); setSlot(''); }} aria-pressed={slotDay === d} className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${slotDay === d ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-300 text-slate-700'}`}>
                    {new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {daySlots.map((s) => (
                  <button key={s} type="button" onClick={() => setSlot(s)} aria-pressed={slot === s} className={`rounded-md border py-1.5 text-xs font-semibold ${slot === s ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                    {new Date(s).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })}
                  </button>
                ))}
              </div>
              {!slot && <p className="mt-1.5 text-[11px] text-slate-500">Choose a time to request. The agent confirms it with you.</p>}
            </div>
          )}
          <textarea
            rows={kind === 'viewing' && hasSlots ? 2 : 4}
            className={input}
            maxLength={2000}
            placeholder={kind === 'viewing' ? 'Preferred days and times' : `I'm interested in ${title}…`}
            value={f.message}
            onChange={(e) => setF({ ...f, message: e.target.value })}
          />
          {!commercial && <details className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <summary className="cursor-pointer text-xs font-semibold text-slate-700">About you (optional, helps the agent reply sooner)</summary>
            <div className="mt-2 space-y-2">
              {listingType !== 'rent' ? (
                <>
                  <select aria-label="Your position" className={input} value={about.position} onChange={(e) => setAbout({ ...about, position: e.target.value })}>
                    <option value="">Your position</option>
                    {POSITIONS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
                  </select>
                  <select aria-label="Mortgage" className={input} value={about.mortgage} onChange={(e) => setAbout({ ...about, mortgage: e.target.value })}>
                    <option value="">Mortgage</option>
                    {MORTGAGES.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
                  </select>
                </>
              ) : null}
              <select aria-label="When do you want to move" className={input} value={about.timeframe} onChange={(e) => setAbout({ ...about, timeframe: e.target.value })}>
                <option value="">When do you want to move</option>
                {TIMEFRAMES.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
              </select>
              <p className="text-[11px] text-slate-500">Saved on this device so you only fill it in once. Only the agent sees it.</p>
            </div>
          </details>}
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-slate-500">Tap to ask a question</p>
            <div className="flex flex-wrap gap-1.5">
              {CHIPS.map((q) => (
                <button key={q} type="button" onClick={() => toggle(q)} aria-pressed={picked.includes(q)} className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${picked.includes(q) ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>{q}</button>
              ))}
            </div>
          </div>
          {state === 'error' && <p className="text-sm text-red-600">Couldn&apos;t send that. Please try again.</p>}
          <FormNotice kind="enquiry" />
          <button disabled={state === 'sending' || (kind === 'viewing' && hasSlots && !slot)} className="w-full rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60">
            {state === 'sending' ? 'Sending…' : kind === 'viewing' ? (hasSlots ? 'Request this time' : 'Request viewing') : 'Send enquiry'}
          </button>
          <p className="text-[11px] leading-snug text-slate-400">Your details go to the agent only to answer this enquiry.</p>
        </form>
      )}
    </div>
  );
}
