'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import type { DirCategory } from '@/lib/place-directory';

const DirMap = dynamic(() => import('./directory-map'), { ssr: false, loading: () => <div className="h-full min-h-[460px] w-full animate-pulse bg-slate-200" /> });

export function PlaceDirectory({ cats, name, center }: { cats: DirCategory[]; name: string; center: [number, number] }) {
  const first = cats.find((c) => c.count > 0)?.key || cats[0].key;
  const [key, setKey] = useState(first);
  const [hover, setHover] = useState<number | null>(null);
  const onHover = useCallback((i: number | null) => setHover(i), []);
  const cat = cats.find((c) => c.key === key)!;
  useEffect(() => setHover(null), [key]);
  const external = (h?: string | null) => !!h && /^https?:/i.test(h);

  return (
    <div>
      <div className="mt-6 flex flex-wrap gap-2.5" role="tablist" aria-label="Local directory groups">
        {cats.map((c) => {
          const on = c.key === key;
          return (
            <button key={c.key} role="tab" aria-selected={on} onClick={() => setKey(c.key)} className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold ${on ? 'border-[#0f5f62] bg-[#0f5f62] text-white' : 'border-slate-300 bg-white text-slate-900 hover:border-[#0f5f62]'}`}>
              {c.label}<span className="text-xs font-bold opacity-85">{c.count > 0 ? c.count : 'Soon'}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-2.5">
          {cat.items.length > 0 ? (
            <>
              <p className="text-[15px] font-semibold text-slate-700">{cat.heading}</p>
              {cat.items.map((it, i) => {
                const inner = (
                  <>
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-white ${hover === i ? 'bg-[#d9a41e] !text-black' : 'bg-[#0f5f62]'}`}>{i + 1}</span>
                    <span className="min-w-0 flex-1"><span className="block text-base font-bold text-slate-900">{it.name}</span><span className="block text-sm text-slate-600">{it.sub}</span></span>
                    <span className="shrink-0 text-sm font-semibold text-slate-900">{it.miles.toFixed(1)} mi</span>
                  </>
                );
                const cls = 'flex items-start gap-3.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3.5 hover:border-[#0f5f62]';
                return (
                  <div key={`${key}-${i}`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                    {it.href ? (external(it.href) ? <a href={it.href} target="_blank" rel="noopener noreferrer nofollow" className={cls}>{inner}</a> : <Link href={it.href} className={cls}>{inner}</Link>) : <div className={cls}>{inner}</div>}
                  </div>
                );
              })}
              {cat.all && <Link href={cat.all.href} className="mt-1 text-sm font-bold text-teal-800 hover:underline">{cat.all.label} &rarr;</Link>}
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-400 bg-slate-50 p-6">
              <p className="text-[17px] font-bold text-slate-900">{cat.key === 'gyms' ? 'Gyms are being added' : `Nothing listed within 3 miles`}</p>
              <p className="mt-1.5 text-[15px] leading-relaxed text-slate-700">{cat.empty || `We have no ${cat.label.toLowerCase()} on file within about 3 miles of ${name}.`}</p>
            </div>
          )}
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{cat.note}</p>
        </div>
        <div className="min-h-[460px] overflow-hidden rounded-[10px] border border-slate-200">
          <DirMap items={cat.items} center={center} centerName={name} hovered={hover} onHover={onHover} />
        </div>
      </div>
    </div>
  );
}
