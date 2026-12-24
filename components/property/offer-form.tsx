'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { MORTGAGES, POSITIONS, readBuyerProfile, saveBuyerProfile } from '@/lib/buyer-profile';
import { FormNotice } from '@/components/ui/form-notice';

const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';

/** A formal offer sent straight to the agent's pipeline. It is an offer to the agent, not an accepted deal. */
export function OfferForm({ propertyId, askingPrice, agentName }: { propertyId: string; askingPrice: number | null; agentName: string }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ amount: '', name: '', email: '', phone: '', position: '', mortgage: '', conditions: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!open) return;
    const p = readBuyerProfile();
    setF((x) => ({ ...x, name: x.name || p.name, email: x.email || p.email, phone: x.phone || p.phone, position: x.position || p.position, mortgage: x.mortgage || p.mortgage }));
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Math.round(Number(f.amount.replace(/[^0-9.]/g, '')));
    if (!amount) return setMsg('Enter your offer in pounds.');
    setState('sending'); setMsg('');
    const { error } = await createSupabaseBrowserClient().rpc('submit_offer', {
      p_property: propertyId, p_amount: amount, p_name: f.name.trim(), p_email: f.email.trim(), p_phone: f.phone.trim(),
      p_position: f.position, p_mortgage: f.mortgage, p_conditions: f.conditions.trim(),
    });
    if (error) {
      setState('error');
      setMsg(/too many/.test(error.message) ? 'You have sent a few offers on this home today. Please wait for the agent to reply.' : /amount/.test(error.message) ? 'That amount looks wrong for this home. Please check it.' : 'Sorry, that did not send. Please check your details and try again.');
      return;
    }
    saveBuyerProfile({ ...readBuyerProfile(), name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), position: f.position, mortgage: f.mortgage });
    setState('done');
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:border-teal-400 hover:text-teal-700">
        Make an offer
      </button>
    );
  }
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-base font-semibold text-slate-900">Make an offer</h3>
      {state === 'done' ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          <Check className="mt-0.5 h-4 w-4 shrink-0" /> Your offer has gone to {agentName}. They will pass it to the seller and reply to you. Nothing is agreed until the seller accepts and contracts are exchanged.
        </div>
      ) : (
        <form onSubmit={submit} className="mt-3 space-y-2.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="offer-amount">Your offer</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">£</span>
              <input id="offer-amount" required inputMode="numeric" className={`${input} pl-7`} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder={askingPrice ? askingPrice.toLocaleString('en-GB') : ''} />
            </div>
          </div>
          <input required className={input} placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={120} />
          <input required type="email" className={input} placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={200} />
          <input type="tel" className={input} placeholder="Phone (optional)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} maxLength={40} />
          <select aria-label="Your position" className={input} value={f.position} onChange={(e) => setF({ ...f, position: e.target.value })}>
            <option value="">Your position (optional)</option>
            {POSITIONS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
          </select>
          <select aria-label="Mortgage" className={input} value={f.mortgage} onChange={(e) => setF({ ...f, mortgage: e.target.value })}>
            <option value="">Mortgage (optional)</option>
            {MORTGAGES.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
          </select>
          <textarea rows={2} className={input} maxLength={900} placeholder="Anything the seller should know, such as a survey or a date you want to complete by (optional)" value={f.conditions} onChange={(e) => setF({ ...f, conditions: e.target.value })} />
          {msg && <p className="text-sm text-red-600">{msg}</p>}
          <FormNotice kind="enquiry" />
          <button disabled={state === 'sending'} className="w-full rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{state === 'sending' ? 'Sending…' : 'Send offer to the agent'}</button>
          <p className="text-[11px] leading-snug text-slate-500">This is an offer, not a contract. The agent passes it to the seller, who can accept, refuse or counter it.</p>
        </form>
      )}
    </div>
  );
}
