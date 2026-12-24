'use client';

import { useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { MORTGAGES, POSITIONS, TIMEFRAMES, labelOf } from '@/lib/buyer-profile';
import { fmtTime, type CalItem, type Profile, type TravelHop } from '@/lib/agent-calendar';

const sel = 'rounded-md border border-[var(--ag-rule)] bg-[var(--ag-field)] px-2 py-1 text-[13px]';
const btn = 'rounded-md border border-[var(--ag-rule)] px-2.5 py-1 text-[12.5px] font-semibold hover:bg-[var(--ag-wash)] disabled:opacity-50';
const when = (d: Date) => d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const PRICE = [['too_high', 'Too high'], ['about_right', 'About right'], ['good_value', 'Good value']] as const;
const COND = [['needs_work', 'Needs work'], ['fair', 'Fair'], ['good', 'Good'], ['excellent', 'Excellent']] as const;
const INTEREST = [['none', 'Not interested'], ['maybe', 'Might offer'], ['keen', 'Keen'], ['very_keen', 'Very keen']] as const;

export function ViewingTools({ item, profiles, hop, onChanged }: { item: CalItem; profiles: Profile[]; hop: TravelHop | null; onChanged: () => void }) {
  const raw = item.id.slice(2);
  const sb = () => createSupabaseBrowserClient();
  const [keyOut, setKeyOut] = useState(item.keyOutAt);
  const [keyBack, setKeyBack] = useState(item.keyBackAt);
  const [two, setTwo] = useState(item.needsTwo);
  const [second, setSecond] = useState(item.secondAssignedTo || '');
  const [valId, setValId] = useState(item.valuationRequestId);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [fbOpen, setFbOpen] = useState(false);
  const [fb, setFb] = useState<{ price: string; condition: string; interest: string; notes: string } | null>(null);
  const [fbSaved, setFbSaved] = useState(false);

  useEffect(() => {
    if (!fbOpen || fb) return;
    sb().from('viewing_feedback').select('price, condition, interest, notes').eq('viewing_id', raw).maybeSingle().then(({ data }) => {
      setFb({ price: data?.price || '', condition: data?.condition || '', interest: data?.interest || '', notes: data?.notes || '' });
      setFbSaved(!!data);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fbOpen]);

  const upd = async (patch: Record<string, unknown>) => {
    setBusy(true); setMsg('');
    const { error } = await sb().from('viewings').update(patch).eq('id', raw);
    setBusy(false);
    if (error) { setMsg('That did not save. Please try again.'); return false; }
    onChanged();
    return true;
  };
  const keyAction = async (kind: 'out' | 'back') => {
    const now = new Date();
    if (await upd(kind === 'out' ? { key_out_at: now.toISOString(), key_back_at: null } : { key_back_at: now.toISOString() })) {
      if (kind === 'out') { setKeyOut(now); setKeyBack(null); } else setKeyBack(now);
    }
  };
  const toggleTwo = async (v: boolean) => { if (await upd(v ? { needs_two: true } : { needs_two: false, second_assigned_to: null })) { setTwo(v); if (!v) setSecond(''); } };
  const pickSecond = async (v: string) => { if (await upd({ second_assigned_to: v || null })) setSecond(v); };
  const toValuation = async () => {
    setBusy(true); setMsg('');
    const client = sb();
    const { data: ag } = await client.from('viewings').select('agency_id, visitor_name, visitor_phone').eq('id', raw).maybeSingle();
    if (!ag) { setBusy(false); return setMsg('Could not find that viewing.'); }
    const { data: enq } = item.enquiryId ? await client.from('enquiries').select('email').eq('id', item.enquiryId).maybeSingle() : { data: null as any };
    const { data: vr, error } = await client.from('valuation_requests').insert({
      agency_id: ag.agency_id, name: ag.visitor_name || 'Viewing visitor', phone: ag.visitor_phone || null, email: enq?.email || item.email || null,
      address: 'Address to confirm', message: `Asked about selling their own home while viewing ${item.address || 'a property'} on ${item.start.toLocaleDateString('en-GB')}. They need to sell first.`, status: 'new',
    }).select('id').single();
    if (error || !vr) { setBusy(false); return setMsg('Could not add the valuation request.'); }
    await client.from('viewings').update({ valuation_request_id: vr.id }).eq('id', raw);
    setBusy(false); setValId(vr.id); setMsg('Added to Valuations to book.'); onChanged();
  };
  const saveFb = async () => {
    if (!fb) return;
    setBusy(true); setMsg('');
    const { data: v } = await sb().from('viewings').select('agency_id, property_id').eq('id', raw).maybeSingle();
    const { error } = await sb().from('viewing_feedback').upsert({
      viewing_id: raw, agency_id: v?.agency_id, property_id: v?.property_id || null, price: fb.price || null, condition: fb.condition || null, interest: fb.interest || null,
      notes: fb.notes.trim() || null, updated_at: new Date().toISOString(),
    });
    setBusy(false);
    if (error) return setMsg('Feedback did not save. Please try again.');
    setFbSaved(true); setMsg('Feedback saved.');
  };

  const b = item.buyer;
  const badges = [
    labelOf(POSITIONS, b?.position), labelOf(MORTGAGES, b?.mortgage), labelOf(TIMEFRAMES, b?.timeframe),
  ].filter(Boolean) as string[];
  const keyOpen = keyOut && !keyBack;
  const leaveBy = hop ? new Date(item.start.getTime() - hop.minutes * 60000) : null;
  const past = item.start.getTime() < Date.now() + 3600_000;

  return (
    <div className="mt-3 space-y-3 border-t border-[var(--ag-rule)] pt-3 text-[13px]">
      {badges.length > 0 && (
        <div>
          <div className="flex flex-wrap gap-1">{badges.map((t) => <span key={t} className="rounded-[3px] bg-[var(--ag-wash)] px-1.5 py-0.5 text-[11px] font-semibold">{t}</span>)}</div>
          <p className="mt-1 text-[11px] text-[var(--ag-muted)]">This is what the buyer said when they enquired. It has not been checked.</p>
        </div>
      )}
      {leaveBy && hop && <p className="text-[12.5px]"><b>Leave by {fmtTime(leaveBy)}</b> to arrive on time. About {hop.minutes} min drive, estimated from the distance.</p>}

      <div>
        <span className="font-semibold">Keys</span>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {!keyOut || keyBack ? <button type="button" className={btn} disabled={busy} onClick={() => keyAction('out')}>Key collected</button> : <button type="button" className={btn} disabled={busy} onClick={() => keyAction('back')}>Key returned</button>}
          <span className="text-[12px] text-[var(--ag-muted)]">{keyOpen ? `Out since ${when(keyOut!)}` : keyBack ? `Returned ${when(keyBack)}` : 'Not signed out'}</span>
        </div>
      </div>

      <div>
        <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={two} disabled={busy} onChange={(e) => toggleTwo(e.target.checked)} className="h-3.5 w-3.5 accent-[var(--ag-action)]" />Needs two negotiators</label>
        {two && (
          <select value={second} onChange={(e) => pickSecond(e.target.value)} aria-label="Second negotiator" className={`${sel} mt-1 w-full`}>
            <option value="">Second person not chosen</option>
            {profiles.filter((p) => p.id !== item.assignedTo).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}
      </div>

      {!valId ? (
        <button type="button" className={btn} disabled={busy} onClick={toValuation}>They need to sell first: add a valuation</button>
      ) : <p className="text-[12px] text-[var(--ag-muted)]">A valuation request has been added for this visitor.</p>}

      {past && (
        <div>
          <button type="button" className="font-semibold underline underline-offset-2" aria-expanded={fbOpen} onClick={() => setFbOpen(!fbOpen)}>{fbOpen ? 'Hide feedback' : 'Add feedback from this viewing'}</button>
          {fbOpen && fb && (
            <div className="mt-2 grid grid-cols-3 gap-2">
              <label className="text-[11px] font-semibold text-[var(--ag-muted)]">Price<select className={`${sel} mt-0.5 w-full`} value={fb.price} onChange={(e) => setFb({ ...fb, price: e.target.value })}><option value="">Not said</option>{PRICE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
              <label className="text-[11px] font-semibold text-[var(--ag-muted)]">Condition<select className={`${sel} mt-0.5 w-full`} value={fb.condition} onChange={(e) => setFb({ ...fb, condition: e.target.value })}><option value="">Not said</option>{COND.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
              <label className="text-[11px] font-semibold text-[var(--ag-muted)]">Interest<select className={`${sel} mt-0.5 w-full`} value={fb.interest} onChange={(e) => setFb({ ...fb, interest: e.target.value })}><option value="">Not said</option>{INTEREST.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
              <textarea rows={2} maxLength={500} value={fb.notes} onChange={(e) => setFb({ ...fb, notes: e.target.value })} placeholder="Anything the seller should hear" aria-label="Feedback notes" className="col-span-3 rounded-md border border-[var(--ag-rule)] bg-[var(--ag-field)] px-2 py-1 text-[13px]" />
              <button type="button" className={`${btn} col-span-3`} disabled={busy} onClick={saveFb}>{fbSaved ? 'Update feedback' : 'Save feedback'}</button>
            </div>
          )}
        </div>
      )}
      {msg && <p role="status" className="text-xs font-semibold">{msg}</p>}
    </div>
  );
}
