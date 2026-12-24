'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type B = { id: string; name: string; city: string | null; whole_of_market: boolean };

export function ReferToBroker({ enquiryId, buyerName }: { enquiryId: string; buyerName: string }) {
  const [open, setOpen] = useState(false);
  const [brokers, setBrokers] = useState<B[] | null>(null);
  const [brokerId, setBrokerId] = useState('');
  const [consent, setConsent] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sentTo, setSentTo] = useState('');
  const sb = () => createSupabaseBrowserClient();

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && brokers === null) {
      const { data, error } = await sb().rpc('agent_referable_brokers');
      if (error) setErr('Could not load brokers. Try again.'); else setBrokers((data as B[]) || []);
    }
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brokerId || !consent) return;
    setBusy(true); setErr('');
    const { data: refId, error } = await sb().rpc('agent_refer_to_broker', { p_enquiry: enquiryId, p_broker: brokerId, p_consent: consent, p_note: note.trim() || null });
    if (error) setErr(error.message.includes('consent') ? 'Tick the box to confirm the buyer agreed.' : 'Could not send that referral. Try again.');
    else {
      setSentTo(brokers?.find((b) => b.id === brokerId)?.name || 'the broker');
      // Tell the broker by email. Best effort: the referral is already saved and shows in their workspace.
      if (typeof refId === 'string') sb().functions.invoke('homeverb-broker-email', { body: { kind: 'referral', id: refId } }).catch(() => null);
    }
    setBusy(false);
  };
  if (sentTo) return <p className="text-xs font-semibold text-emerald-800">Referred to {sentTo}. Follow it on the <a href="/dashboard/referrals" className="underline">Referrals</a> page.</p>;
  return (
    <div className="w-full">
      <button type="button" onClick={toggle} aria-expanded={open} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700">Refer to a broker</button>
      {open && (
        <form onSubmit={send} className="mt-3 max-w-xl space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
          {brokers === null && !err && <p className="text-slate-500">Loading brokers…</p>}
          {brokers && brokers.length === 0 && <p className="text-slate-600">No verified, subscribed brokers are listed yet, so there is nobody to refer to.</p>}
          {brokers && brokers.length > 0 && (
            <>
              <label className="block text-xs font-semibold text-slate-600">Broker<select value={brokerId} onChange={(e) => setBrokerId(e.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"><option value="">Choose a broker…</option>{brokers.map((b) => <option key={b.id} value={b.id}>{b.name}{b.city ? `, ${b.city}` : ''}{b.whole_of_market ? ' (whole of market)' : ''}</option>)}</select></label>
              <label className="block text-xs font-semibold text-slate-600">Note for the broker (optional)<input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm" /></label>
              <label className="flex items-start gap-2"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#124E50]" /><span>{buyerName} has told me they are happy for this broker to contact them. Their name, phone, email and what they told you about their situation go to this broker only.</span></label>
              <button type="submit" disabled={!brokerId || !consent || busy} className="rounded-md bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Send referral</button>
            </>
          )}
          {err && <p role="alert" className="text-xs font-semibold text-red-700">{err}</p>}
        </form>
      )}
    </div>
  );
}
