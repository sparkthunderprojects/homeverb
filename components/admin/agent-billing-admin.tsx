'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { STATUS_LABEL, formatDate } from '@/lib/agency-billing';

export type BillingRow = {
  agent_id: string; name: string; branch_name: string | null; created_at: string;
  grandfathered: boolean; manual_grant: boolean; access_until: string | null; free_from: string | null; note: string | null;
  status: string; quantity: number | null; trial_end: string | null; current_period_end: string | null; mandate_status: string | null;
  last_event: string | null; last_event_at: string | null; free_until: string | null; branches: number; feed_allowed: { allowed: boolean; reason: string };
};
const input = 'rounded-[3px] border border-slate-300 px-2 py-1.5 text-sm';
const btn = 'border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-50';

export function SettingsBox({ switchOn, priceId, taxRateId, freeMonths }: { switchOn: boolean; priceId: string; taxRateId: string; freeMonths: string }) {
  const [v, setV] = useState({ on: switchOn ? 'on' : 'off', price: priceId, tax: taxRateId, months: freeMonths });
  const [msg, setMsg] = useState<Record<string, string>>({});
  const router = useRouter();
  const save = async (key: string, value: string, tag: string) => {
    setMsg((m) => ({ ...m, [tag]: 'Saving...' }));
    const { error } = await createSupabaseBrowserClient().rpc('admin_set_agent_billing_control', { p_key: key, p_value: value.trim() });
    setMsg((m) => ({ ...m, [tag]: error ? `Could not save: ${error.message}` : 'Saved.' }));
    if (!error) router.refresh();
  };
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-slate-800">Agent subscriptions switch</label>
        <p className="text-xs text-slate-500">Off: nothing is charged and every agency can upload a feed, exactly as before. On: agencies need a Direct Debit set up (free period counts) unless grandfathered or granted access below.</p>
        <div className="mt-1 flex items-center gap-2">
          <select value={v.on} onChange={(e) => { setV({ ...v, on: e.target.value }); save('agent_subscriptions_enabled', e.target.value, 'on'); }} className={input}><option value="off">Off</option><option value="on">On</option></select>
          {msg.on && <span role="status" className="text-xs text-slate-600">{msg.on}</span>}
        </div>
      </div>
      {([
        ['agent_subscriptions_price_id', 'Stripe price id (255 GBP per branch per month, test mode)', 'price', 'price_...', 'The price id from Stripe, Product catalogue. Create it as a recurring monthly GBP price with the amount 255.00 per unit; the quantity is the number of branches.'],
        ['agent_subscriptions_tax_rate_id', 'Stripe VAT tax rate id (optional)', 'tax', 'txr_...', 'Create a 20% VAT tax rate in Stripe (exclusive) and paste its id so VAT is added to the invoice. Leave empty only if you handle VAT another way.'],
        ['agent_subscriptions_free_months', 'Free months', 'months', '6', 'Counted from the agency sign-up date, or the date set for that agency below.'],
      ] as const).map(([key, label, tag, ph, help]) => (
        <div key={key}>
          <label className="block text-sm font-semibold text-slate-800">{label}</label>
          <p className="text-xs text-slate-500">{help}</p>
          <div className="mt-1 flex items-center gap-2">
            <input value={(v as any)[tag]} placeholder={ph} onChange={(e) => setV({ ...v, [tag]: e.target.value })} className={`w-full max-w-sm ${input}`} />
            <button type="button" className={btn} onClick={() => save(key, (v as any)[tag], tag)}>Save</button>
            {msg[tag] && <span role="status" className="text-xs text-slate-600">{msg[tag]}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function AgencyRow({ r }: { r: BillingRow }) {
  const [gf, setGf] = useState(r.grandfathered);
  const [grant, setGrant] = useState(r.manual_grant);
  const [until, setUntil] = useState(r.access_until ? r.access_until.slice(0, 10) : '');
  const [from, setFrom] = useState(r.free_from ? r.free_from.slice(0, 10) : '');
  const [note, setNote] = useState(r.note || '');
  const [msg, setMsg] = useState('');
  const router = useRouter();
  const save = async () => {
    setMsg('Saving...');
    const { error } = await createSupabaseBrowserClient().rpc('admin_set_billing_flag', {
      p_agent: r.agent_id, p_grandfathered: gf, p_manual_grant: grant,
      p_access_until: grant && until ? new Date(until + 'T23:59:59Z').toISOString() : null,
      p_free_from: from ? new Date(from + 'T00:00:00Z').toISOString() : null, p_note: note || null,
    });
    setMsg(error ? `Could not save: ${error.message}` : 'Saved.');
    if (!error) router.refresh();
  };
  return (
    <li className="border-t border-slate-200 px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-slate-900">{r.name}{r.branch_name ? ` (${r.branch_name})` : ''}</p>
          <p className="text-xs text-slate-500">Signed up {formatDate(r.created_at)} · {r.branches} branch{r.branches === 1 ? '' : 'es'} · free period ends {formatDate(r.trial_end || r.free_until)}</p>
        </div>
        <div className="text-right text-sm">
          <p><span className="font-medium">{STATUS_LABEL[r.status] || r.status}</span>{r.quantity ? ` · quantity ${r.quantity}` : ''}{r.mandate_status ? ` · mandate ${r.mandate_status}` : ''}</p>
          <p className={r.feed_allowed.allowed ? 'text-emerald-700' : 'text-red-700'}>Feed: {r.feed_allowed.allowed ? 'allowed' : 'blocked'} ({r.feed_allowed.reason.replace(/_/g, ' ')})</p>
          {r.last_event && <p className="text-xs text-slate-500">Last Stripe event: {r.last_event}{r.last_event_at ? `, ${new Date(r.last_event_at).toLocaleString('en-GB')}` : ''}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={gf} onChange={(e) => setGf(e.target.checked)} /> Grandfathered (keeps feed access without a subscription)</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={grant} onChange={(e) => setGrant(e.target.checked)} /> Grant access</label>
        {grant && <label className="flex items-center gap-1 text-xs text-slate-600">until <input type="date" value={until} onChange={(e) => setUntil(e.target.value)} className={input} /> <span>(empty = no end date)</span></label>}
        <label className="flex items-center gap-1 text-xs text-slate-600">Free period counts from <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={input} /> <span>(empty = sign-up date)</span></label>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note" className={`w-56 ${input}`} />
        <button type="button" className={btn} onClick={save}>Save</button>
        {msg && <span role="status" className="text-xs text-slate-600">{msg}</span>}
      </div>
    </li>
  );
}
