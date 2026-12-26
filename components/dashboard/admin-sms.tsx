'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type Pack = { id: string; name: string; credits: number; price_pence: number; active: boolean; sort: number };
const field = 'rounded-[3px] border border-slate-300 bg-white px-2 py-1.5 text-sm';

export function AdminSms({ packs, cost, agencies }: { packs: Pack[]; cost: number; agencies: { id: string; name: string }[] }) {
  const router = useRouter();
  const sb = () => createSupabaseBrowserClient();
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [rows, setRows] = useState(packs);
  const [c, setC] = useState(String(cost));
  const [ag, setAg] = useState(''); const [n, setN] = useState(''); const [note, setNote] = useState('');
  const done = (m: string) => { setOk(m); setErr(''); router.refresh(); };
  const fail = (m: string) => { setErr(m); setOk(''); };

  const savePack = async (p: Pack) => {
    const { error } = await sb().from('sms_packs').update({ name: p.name.trim(), credits: p.credits, price_pence: p.price_pence, active: p.active, sort: p.sort }).eq('id', p.id);
    error ? fail('Could not save that pack. Check the numbers are above zero.') : done('Pack saved.');
  };
  const addPack = async () => {
    const { data, error } = await sb().from('sms_packs').insert({ name: 'New pack', credits: 100, price_pence: 1200, sort: rows.length + 1, active: false }).select('id, name, credits, price_pence, active, sort').single();
    if (error || !data) return fail('Could not add a pack.');
    setRows([...rows, data as Pack]); done('Pack added. It stays hidden until you tick Selling.');
  };
  const saveCost = async () => {
    const v = Number(c);
    if (!(v >= 0)) return fail('Enter your cost per text in pence, for example 4.5.');
    const { error } = await sb().from('sms_settings').update({ cost_pence_per_credit: v }).eq('id', 1);
    error ? fail('Could not save.') : done('Cost saved.');
  };
  const grant = async (e: React.FormEvent) => {
    e.preventDefault();
    const credits = parseInt(n, 10);
    if (!ag || !credits) return fail('Choose an agency and a number of credits (use a minus to take some away).');
    const { error } = await sb().rpc('sms_admin_grant', { p_agency: ag, p_credits: credits, p_note: note || 'Added by Homeverb' });
    if (error) return fail('Could not change the credits.');
    setN(''); setNote(''); done('Credits updated.');
  };
  const set = (i: number, patch: Partial<Pack>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-8">
      {err && <p role="alert" className="text-sm font-semibold text-red-700">{err}</p>}
      {ok && <p role="status" className="text-sm font-semibold text-emerald-800">{ok}</p>}
      <section aria-label="What a text costs you">
        <h2 className="text-lg font-semibold text-slate-900">What a text costs you</h2>
        <p className="mb-2 text-sm text-slate-600">Your SMS provider&apos;s price for one text, in pence. Check your real rate on your provider&apos;s invoice. The margin figures above use this number.</p>
        <div className="flex items-center gap-2"><input className={`${field} w-28`} value={c} onChange={(e) => setC(e.target.value)} inputMode="decimal" aria-label="Cost per text in pence" /><span className="text-sm text-slate-600">pence per credit</span><button type="button" onClick={saveCost} className="rounded-[3px] bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white">Save</button></div>
      </section>
      <section aria-label="Credit packs">
        <h2 className="text-lg font-semibold text-slate-900">Credit packs</h2>
        <p className="mb-2 text-sm text-slate-600">What agents pay. Only packs ticked Selling show on their SMS page.</p>
        <div className="overflow-x-auto rounded-[3px] border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-3 py-2">Name</th><th className="px-3 py-2">Credits</th><th className="px-3 py-2">Price (£)</th><th className="px-3 py-2">Per text</th><th className="px-3 py-2">Margin per text</th><th className="px-3 py-2">Selling</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((p, i) => {
                const per = p.credits ? p.price_pence / p.credits : 0;
                const m = per - Number(c || 0);
                return (
                  <tr key={p.id}>
                    <td className="px-3 py-2"><input className={`${field} w-32`} value={p.name} onChange={(e) => set(i, { name: e.target.value })} aria-label="Pack name" /></td>
                    <td className="px-3 py-2"><input className={`${field} w-20`} type="number" min={1} value={p.credits} onChange={(e) => set(i, { credits: Math.max(1, Number(e.target.value) || 1) })} aria-label="Credits" /></td>
                    <td className="px-3 py-2"><input className={`${field} w-24`} type="number" min={0.01} step="0.01" value={(p.price_pence / 100).toFixed(2)} onChange={(e) => set(i, { price_pence: Math.max(1, Math.round(Number(e.target.value) * 100) || 1) })} aria-label="Price in pounds" /></td>
                    <td className="px-3 py-2 tabular-nums">{per.toFixed(1)}p</td>
                    <td className={`px-3 py-2 tabular-nums font-semibold ${m < 0 ? 'text-red-700' : 'text-emerald-800'}`}>{m.toFixed(1)}p</td>
                    <td className="px-3 py-2"><input type="checkbox" checked={p.active} onChange={(e) => set(i, { active: e.target.checked })} aria-label="Selling" /></td>
                    <td className="px-3 py-2"><button type="button" onClick={() => savePack(p)} className="rounded-[3px] bg-slate-900 px-3 py-1 text-xs font-semibold text-white">Save</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={addPack} className="mt-2 text-sm font-semibold text-slate-800 underline underline-offset-2">Add a pack</button>
        <p className="mt-2 text-xs text-slate-500">Margin is the price per text minus your cost per text. It does not include card fees or VAT, so check those with your accountant.</p>
      </section>
      <section aria-label="Give or take credits">
        <h2 className="text-lg font-semibold text-slate-900">Give or take credits</h2>
        <form onSubmit={grant} className="mt-2 flex flex-wrap items-end gap-2">
          <label className="text-xs font-semibold text-slate-600">Agency<select className={`${field} mt-1 block w-56`} value={ag} onChange={(e) => setAg(e.target.value)}><option value="">Choose…</option>{agencies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
          <label className="text-xs font-semibold text-slate-600">Credits<input className={`${field} mt-1 block w-24`} value={n} onChange={(e) => setN(e.target.value)} inputMode="numeric" placeholder="50" /></label>
          <label className="text-xs font-semibold text-slate-600">Reason<input className={`${field} mt-1 block w-56`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Free trial credits" /></label>
          <button type="submit" className="rounded-[3px] bg-slate-900 px-3 py-2 text-sm font-semibold text-white">Update</button>
        </form>
      </section>
    </div>
  );
}
