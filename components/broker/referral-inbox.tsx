'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { REFERRAL_STAGES, daysSince } from '@/lib/broker-ws';

type Ref = { id: string; broker_id: string; property_label: string | null; buyer_name: string; buyer_email: string | null; buyer_phone: string | null; buyer_note: string | null; stage: string; created_at: string; consent_at: string; agency_name?: string };
const field = 'rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm';
const ago = (iso: string) => { const h = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 3600000)); return h < 1 ? 'under an hour ago' : h < 48 ? `${h} hours ago` : `${daysSince(iso)} days ago`; };

export function ReferralInbox({ brokerId, rows: initial }: { brokerId: string; rows: Ref[] }) {
  const router = useRouter();
  const sb = () => createSupabaseBrowserClient();
  const [rows, setRows] = useState(initial);
  const [call, setCall] = useState<string | null>(null);
  const [at, setAt] = useState('');
  const [err, setErr] = useState('');

  const setStage = async (r: Ref, stage: string) => {
    setRows((c) => c.map((x) => (x.id === r.id ? { ...x, stage } : x)));
    const { error } = await sb().from('broker_referrals').update({ stage, stage_updated_at: new Date().toISOString() }).eq('id', r.id);
    if (error) { setErr('That did not save.'); router.refresh(); }
  };
  const book = async (r: Ref) => {
    if (!at) return;
    const { error } = await sb().from('broker_appointments').insert({ broker_id: brokerId, title: `Call: ${r.buyer_name}`, kind: 'call', starts_at: new Date(at).toISOString(), duration_minutes: 30 });
    if (error) return setErr('Could not book that call.');
    await setStage(r, 'contacted'); setCall(null); setAt(''); setErr('');
  };
  const startCase = async (r: Ref) => {
    const { data, error } = await sb().from('broker_cases').insert({ broker_id: brokerId, referral_id: r.id, client_name: r.buyer_name, client_email: r.buyer_email, client_phone: r.buyer_phone, property_address: r.property_label, notes: r.buyer_note }).select('id').single();
    if (error || !data) return setErr('Could not start a case.');
    await setStage(r, 'fact_find');
    router.push('/broker/cases');
  };
  const decline = async (r: Ref) => { if (confirm(`Decline the referral for ${r.buyer_name}? The agent will see it as declined.`)) await setStage(r, 'declined'); };

  const live = rows.filter((r) => r.stage !== 'declined' && r.stage !== 'closed');
  const gone = rows.filter((r) => r.stage === 'declined' || r.stage === 'closed');
  const idx = (s: string) => REFERRAL_STAGES.findIndex(([v]) => v === s);
  const card = (r: Ref) => (
    <li key={r.id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><b className="text-slate-900">{r.buyer_name}{r.property_label ? ` · ${r.property_label}` : ''}</b><span className="text-xs text-slate-500">Referred {ago(r.created_at)}</span></div>
      {r.buyer_note && <p className="mt-1 text-slate-600">{r.buyer_note}</p>}
      <p className="mt-1 text-xs text-slate-600">The agent says the buyer agreed to be contacted by you. {[r.buyer_phone, r.buyer_email].filter(Boolean).join(' · ') || 'No contact details given.'}</p>
      {r.stage === 'declined' || r.stage === 'closed' ? <p className="mt-2 text-xs font-semibold text-slate-500">{r.stage === 'declined' ? 'Declined' : 'Closed'}</p> : (
        <>
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs" aria-label="Stage">
            {REFERRAL_STAGES.map(([v, l], i) => <span key={v} className={`rounded-[3px] px-2 py-0.5 ${i < idx(r.stage) ? 'bg-emerald-100 text-emerald-900' : i === idx(r.stage) ? 'bg-[#124E50] text-white' : 'bg-slate-100 text-slate-600'}`}>{l}</span>)}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {call === r.id ? (
              <><input type="datetime-local" aria-label="Call time" className={field} value={at} onChange={(e) => setAt(e.target.value)} /><button type="button" disabled={!at} onClick={() => book(r)} className="rounded-md bg-[#124E50] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Save call</button><button type="button" onClick={() => setCall(null)} className="text-xs font-semibold text-slate-600 underline">Cancel</button></>
            ) : (
              <>
                {r.stage === 'referred' && <button type="button" onClick={() => setCall(r.id)} className="rounded-md bg-[#124E50] px-3 py-1.5 text-xs font-semibold text-white">Book a call</button>}
                {r.stage === 'referred' && <button type="button" onClick={() => setStage(r, 'contacted')} className="rounded-md border border-[#124E50] bg-white px-3 py-1.5 text-xs font-semibold text-[#124E50]">Mark as contacted</button>}
                {idx(r.stage) < 2 && <button type="button" onClick={() => startCase(r)} className="rounded-md border border-[#124E50] bg-white px-3 py-1.5 text-xs font-semibold text-[#124E50]">Start a case</button>}
                {r.stage === 'referred' && <button type="button" onClick={() => decline(r)} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">Decline</button>}
                {idx(r.stage) >= 2 && <span className="text-xs text-slate-500">Move it on from the Cases page. The agent&apos;s view updates with it.</span>}
              </>
            )}
          </div>
        </>
      )}
    </li>
  );
  return (
    <div>
      {err && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">{err}</p>}
      {rows.length === 0 ? <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">No referrals yet. When an estate agent introduces a buyer to you, it appears here.</p> : <ul className="space-y-3">{live.map(card)}</ul>}
      {gone.length > 0 && <details className="mt-6"><summary className="cursor-pointer text-sm font-semibold text-slate-700">Declined and closed ({gone.length})</summary><ul className="mt-3 space-y-3">{gone.map(card)}</ul></details>}
    </div>
  );
}
