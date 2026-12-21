'use client';

import { useEffect, useState } from 'react';
import { formatMoney } from '@/lib/property-utils';

const KEY = 'hv_budget';

function read(): number {
  try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; }
}
export function setBudget(v: number) {
  try { if (v > 0) localStorage.setItem(KEY, String(Math.round(v))); else localStorage.removeItem(KEY); } catch {}
  window.dispatchEvent(new Event('hv-budget'));
}
export function useBudget(): number {
  const [b, setB] = useState(0);
  useEffect(() => {
    setB(read());
    const h = () => setB(read());
    window.addEventListener('hv-budget', h);
    return () => window.removeEventListener('hv-budget', h);
  }, []);
  return b;
}

/** Small control in the search bar: set the most you want to spend, cards then show if each home fits. */
export function BudgetControl() {
  const b = useBudget();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState('');
  useEffect(() => { setV(b ? String(b) : ''); }, [b]);
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${b ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'}`}>
        {b ? `Budget ${formatMoney(b)}` : 'Set my budget'}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-1 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
          <label className="block text-xs font-medium text-slate-600">The most you would spend (£)
            <input type="number" min={0} step={5000} value={v} onChange={(e) => setV(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => { setBudget(Number(v) || 0); setOpen(false); }} className="flex-1 rounded-lg bg-[#124E50] px-3 py-1.5 text-xs font-semibold text-white">Save</button>
            {b > 0 && <button type="button" onClick={() => { setBudget(0); setOpen(false); }} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600">Clear</button>}
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Stays on this device. <a href="/affordability" className="text-teal-700 underline">Work out what you can afford</a></p>
        </div>
      )}
    </div>
  );
}

export function BudgetFit({ price, listingType }: { price: number | null; listingType: string }) {
  const b = useBudget();
  if (!b || !price || listingType !== 'sale') return null;
  const over = price - b;
  return over <= 0
    ? <span className="rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">Within budget</span>
    : <span className="rounded-md bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700 shadow-sm ring-1 ring-amber-300">{formatMoney(over)} over</span>;
}
