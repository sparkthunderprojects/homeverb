'use client';

import { useEffect, useState } from 'react';

const KEY = 'hv_price_mode';
export type PriceMode = 'price' | 'monthly';

function read(): PriceMode {
  try { return localStorage.getItem(KEY) === 'monthly' ? 'monthly' : 'price'; } catch { return 'price'; }
}

export function usePriceMode(): PriceMode {
  const [m, setM] = useState<PriceMode>('price');
  useEffect(() => {
    setM(read());
    const h = () => setM(read());
    window.addEventListener('hv-price-mode', h);
    return () => window.removeEventListener('hv-price-mode', h);
  }, []);
  return m;
}

/** Switches search results between asking price and estimated monthly payment. */
export function PriceModeToggle() {
  const m = usePriceMode();
  const set = (v: PriceMode) => {
    try { localStorage.setItem(KEY, v); } catch {}
    window.dispatchEvent(new Event('hv-price-mode'));
  };
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold" role="group" aria-label="Show prices as">
      {([['price', 'Price'], ['monthly', 'Per month']] as const).map(([k, l]) => (
        <button key={k} type="button" onClick={() => set(k)} aria-pressed={m === k} className={`rounded-md px-2.5 py-1.5 ${m === k ? 'bg-[#124E50] text-white' : 'text-slate-600 hover:text-slate-900'}`}>{l}</button>
      ))}
    </div>
  );
}
