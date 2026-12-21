'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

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
}) {
  const [kind, setKind] = useState<'enquiry' | 'viewing'>('enquiry');
  const [f, setF] = useState({ name: '', email: '', phone: '', message: '' });
  useEffect(() => {
    const h = (e: Event) => { const m = (e as CustomEvent).detail?.message; if (m) setF((x) => ({ ...x, message: x.message ? `${x.message}\n${m}` : m })); };
    window.addEventListener('hv-prefill-enquiry', h);
    return () => window.removeEventListener('hv-prefill-enquiry', h);
  }, []);
  const [picked, setPicked] = useState<string[]>([]);
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('sending');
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
    });
    setState(error ? 'error' : 'done');
  };

  const CHIPS = listingType === 'rent'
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
          <Check className="mt-0.5 h-4 w-4 shrink-0" /> Thanks {f.name.split(' ')[0]}. {agentName} has your {kind === 'viewing' ? 'viewing request' : 'enquiry'}.
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-2.5">
          <input required className={input} placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={120} />
          <input required type="email" className={input} placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={200} />
          <input type="tel" className={input} placeholder="Phone (optional)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} maxLength={40} />
          <textarea
            rows={4}
            className={input}
            maxLength={2000}
            placeholder={kind === 'viewing' ? 'Preferred days and times' : `I'm interested in ${title}…`}
            value={f.message}
            onChange={(e) => setF({ ...f, message: e.target.value })}
          />
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-slate-500">Tap to ask a question</p>
            <div className="flex flex-wrap gap-1.5">
              {CHIPS.map((q) => (
                <button key={q} type="button" onClick={() => toggle(q)} aria-pressed={picked.includes(q)} className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${picked.includes(q) ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>{q}</button>
              ))}
            </div>
          </div>
          {state === 'error' && <p className="text-sm text-red-600">Couldn&apos;t send that. Please try again.</p>}
          <button disabled={state === 'sending'} className="w-full rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60">
            {state === 'sending' ? 'Sending…' : kind === 'viewing' ? 'Request viewing' : 'Send enquiry'}
          </button>
          <p className="text-[11px] leading-snug text-slate-400">Your details go to the agent only to answer this enquiry.</p>
        </form>
      )}
    </div>
  );
}
