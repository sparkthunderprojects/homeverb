'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { bumpPublicData } from '@/lib/revalidate';

export type BulkRow = { id: string; title: string; price: number | null; status: string; listing_type: string };
const STATUS: Record<string, string> = { available: 'Live', under_offer: 'Under offer', withdrawn: 'Paused', scheduled: 'Scheduled', sold: 'Sold', let: 'Let' };
const inp = 'border border-slate-300 px-2 py-1.5 text-sm';

export function BulkListings({ rows }: { rows: BulkRow[] }) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [amt, setAmt] = useState('');
  const [mode, setMode] = useState<'reduce_pct' | 'reduce_amt'>('reduce_pct');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const router = useRouter();
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const ids = Array.from(sel);
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const all = sel.size === rows.length && rows.length > 0;

  const run = async (action: string, amount?: number, confirmText?: string) => {
    if (!ids.length) return setMsg('Tick at least one home first.');
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true); setMsg('');
    const { data, error } = await sb.rpc('bulk_update_properties', { p_ids: ids, p_action: action, p_amount: amount ?? null });
    setBusy(false);
    if (error) return setMsg(error.message || 'Could not do that.');
    setMsg(`Changed ${data} ${Number(data) === 1 ? 'home' : 'homes'}.`); setSel(new Set()); bumpPublicData(); router.refresh();
  };
  const dup = async () => {
    if (ids.length !== 1) return setMsg('Tick exactly one home to duplicate.');
    setBusy(true); setMsg('');
    const { data, error } = await sb.rpc('duplicate_property', { p_id: ids[0] });
    setBusy(false);
    if (error) return setMsg(error.message || 'Could not duplicate that.');
    router.push(`/dashboard/listings/${data}/edit`);
  };
  const n = Number(amt);
  return (
    <div>
      <div className="sticky top-0 z-10 mb-3 border border-slate-200 bg-white p-3 text-sm" style={{ borderRadius: 3 }}>
        <p className="mb-2 font-semibold text-slate-900">{sel.size} selected</p>
        <div className="flex flex-wrap items-center gap-2">
          <select value={mode} onChange={(e) => setMode(e.target.value as any)} className={inp} style={{ borderRadius: 3 }}><option value="reduce_pct">Reduce price by %</option><option value="reduce_amt">Reduce price by £</option></select>
          <input value={amt} onChange={(e) => setAmt(e.target.value)} inputMode="decimal" placeholder={mode === 'reduce_pct' ? 'e.g. 2' : 'e.g. 5000'} className={`${inp} w-28`} style={{ borderRadius: 3 }} />
          <button disabled={busy || !(n > 0)} onClick={() => run(mode, n, `Reduce the price of ${sel.size} home(s) by ${mode === 'reduce_pct' ? n + '%' : '£' + n.toLocaleString('en-GB')}? Buyers with alerts may be told of the reduction.`)} className="bg-[#124E50] px-3 py-1.5 font-semibold text-white disabled:opacity-40" style={{ borderRadius: 3 }}>Apply</button>
          <span className="mx-1 text-slate-300">|</span>
          <button disabled={busy} onClick={() => run('pause', undefined, `Pause ${sel.size} home(s)? They stop showing publicly.`)} className="border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700" style={{ borderRadius: 3 }}>Pause</button>
          <button disabled={busy} onClick={() => run('resume')} className="border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700" style={{ borderRadius: 3 }}>Resume</button>
          <button disabled={busy} onClick={() => run('under_offer')} className="border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700" style={{ borderRadius: 3 }}>Mark under offer</button>
          <button disabled={busy} onClick={dup} className="border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700" style={{ borderRadius: 3 }}>Duplicate</button>
        </div>
        {msg && <p className="mt-2 text-slate-700">{msg}</p>}
      </div>
      <table className="w-full bg-white text-left text-sm">
        <thead className="border-b border-slate-200 text-xs text-slate-500"><tr><th className="p-3"><input type="checkbox" checked={all} onChange={() => setSel(all ? new Set() : new Set(rows.map((r) => r.id)))} aria-label="Select all" /></th><th className="p-3 font-medium">Home</th><th className="p-3 font-medium">Price</th><th className="p-3 font-medium">Status</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id} className="border-t border-slate-100">
            <td className="p-3"><input type="checkbox" checked={sel.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.title}`} /></td>
            <td className="p-3"><Link href={`/dashboard/listings/${r.id}`} className="font-medium text-slate-900 hover:underline">{r.title}</Link></td>
            <td className="p-3">{r.price ? `£${r.price.toLocaleString('en-GB')}${r.listing_type === 'rent' ? ' pcm' : ''}` : '-'}</td>
            <td className="p-3">{STATUS[r.status] || r.status}</td>
          </tr>))}
        </tbody>
      </table>
    </div>
  );
}
