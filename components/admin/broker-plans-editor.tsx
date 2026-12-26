'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type Plan = { id: string; name: string; description: string | null; price_pence: number; billing_interval: string; active: boolean; sort: number };
const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-2 py-1.5 text-sm';

export function BrokerPlansEditor({ plans: initial }: { plans: Plan[] }) {
  const router = useRouter();
  const sb = () => createSupabaseBrowserClient();
  const [plans, setPlans] = useState(initial);
  const [err, setErr] = useState('');
  const [f, setF] = useState({ name: '', price: '', interval: 'month', description: '' });

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const pence = Math.round(parseFloat(f.price) * 100);
    if (!f.name.trim() || !(pence > 0)) return setErr('Give the plan a name and a price above zero.');
    const { data, error } = await sb().from('broker_plans').insert({ name: f.name.trim(), price_pence: pence, billing_interval: f.interval, description: f.description.trim() || null, sort: plans.length }).select('*').single();
    if (error || !data) return setErr('Could not add that plan.');
    setPlans([...plans, data as Plan]); setF({ name: '', price: '', interval: 'month', description: '' }); setErr('');
  };
  const patch = async (p: Plan, v: Partial<Plan>) => {
    setPlans((c) => c.map((x) => (x.id === p.id ? { ...x, ...v } : x)));
    const { error } = await sb().from('broker_plans').update(v).eq('id', p.id);
    if (error) { setErr('That did not save.'); router.refresh(); } else setErr('');
  };
  return (
    <div>
      <form onSubmit={add} className="mb-6 grid gap-2 rounded-[3px] border border-slate-200 bg-white p-4 sm:grid-cols-6" aria-label="Add a plan">
        <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Plan name<input className={`${field} mt-1`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Price (£)<input inputMode="decimal" className={`${field} mt-1`} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Billed<select className={`${field} mt-1`} value={f.interval} onChange={(e) => setF({ ...f, interval: e.target.value })}><option value="month">Monthly</option><option value="year">Yearly</option></select></label>
        <label className="text-xs font-semibold text-slate-600 sm:col-span-2">What it includes<input className={`${field} mt-1`} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
        <div className="sm:col-span-6"><button type="submit" className="rounded-[3px] bg-teal-700 px-4 py-2 text-sm font-semibold text-white">Add plan</button> <span className="ml-2 text-xs text-slate-500">New plans start switched off.</span></div>
      </form>
      {err && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">{err}</p>}
      {plans.length === 0 ? <p className="rounded-[3px] border border-slate-200 bg-white p-6 text-sm text-slate-600">No plans yet. Brokers see &ldquo;plans are not open yet&rdquo; until you switch one on.</p> : (
        <ul className="divide-y divide-slate-200 rounded-[3px] border border-slate-200 bg-white">
          {plans.map((p) => (
            <li key={p.id} className="grid items-end gap-2 p-3 text-sm sm:grid-cols-6">
              <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Name<input className={`${field} mt-1`} defaultValue={p.name} onBlur={(e) => e.target.value.trim() && e.target.value !== p.name && patch(p, { name: e.target.value.trim() })} /></label>
              <label className="text-xs font-semibold text-slate-600">Price (£)<input inputMode="decimal" className={`${field} mt-1`} defaultValue={(p.price_pence / 100).toString()} onBlur={(e) => { const v = Math.round(parseFloat(e.target.value) * 100); if (v > 0 && v !== p.price_pence) patch(p, { price_pence: v }); }} /></label>
              <label className="text-xs font-semibold text-slate-600">Billed<select className={`${field} mt-1`} value={p.billing_interval} onChange={(e) => patch(p, { billing_interval: e.target.value })}><option value="month">Monthly</option><option value="year">Yearly</option></select></label>
              <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Includes<input className={`${field} mt-1`} defaultValue={p.description || ''} onBlur={(e) => e.target.value !== (p.description || '') && patch(p, { description: e.target.value.trim() || null })} /></label>
              <label className="flex items-center gap-2 sm:col-span-6"><input type="checkbox" checked={p.active} onChange={(e) => patch(p, { active: e.target.checked })} className="accent-teal-700" />Offer this plan to brokers</label>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 max-w-2xl text-xs text-slate-500">Price changes apply to new subscribers. Brokers who already subscribed keep the price they signed up at. Check with your accountant whether prices should include VAT.</p>
    </div>
  );
}
