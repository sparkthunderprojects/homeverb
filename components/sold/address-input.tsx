'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Home, MapPin, Route, Search } from 'lucide-react';

type Suggestion = { kind: 'address' | 'street' | 'postcode' | 'town'; label: string; sub?: string; href: string };

const ICON = { address: Home, street: Route, postcode: MapPin, town: MapPin } as const;

/** Search box with predictive suggestions: type a street address with a town or postcode and pick the home. */
export function AddressInput({ value, onChange, placeholder, className = '', mapHref }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string; mapHref?: (href: string) => string }) {
  const router = useRouter();
  const [items, setItems] = useState<Suggestion[]>([]);
  const [hint, setHint] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 3) { setItems([]); setHint(''); return; }
    const n = ++seq.current;
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/sold-suggest?q=${encodeURIComponent(q)}`);
        if (!r.ok || n !== seq.current) return;
        const d = await r.json();
        setItems(d.suggestions || []);
        setHint(d.hint || '');
        setActive(-1);
      } catch { /* leave the last suggestions */ }
    }, 220);
    return () => clearTimeout(t);
  }, [value]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const go = (s: Suggestion) => { setOpen(false); router.push(mapHref ? mapHref(s.href) : s.href); };
  const showList = open && (items.length > 0 || hint);

  return (
    <div ref={box} className="relative min-w-0 flex-1">
      <input
        value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!showList) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
          else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); go(items[active]); }
          else if (e.key === 'Escape') setOpen(false);
        }}
        placeholder={placeholder}
        aria-label="Search sold prices"
        aria-autocomplete="list"
        aria-expanded={!!showList}
        role="combobox"
        autoComplete="off"
        className={className}
      />
      {showList && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white text-left shadow-lg">
          <ul role="listbox">
            {items.map((s, i) => {
              const Icon = ICON[s.kind];
              return (
                <li key={`${s.href}-${i}`} role="option" aria-selected={i === active}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(s)} onMouseEnter={() => setActive(i)} className={`flex w-full items-center gap-3 px-3 py-2.5 text-left ${i === active ? 'bg-teal-50' : 'hover:bg-slate-50'}`}>
                    <Icon className="h-4 w-4 shrink-0 text-teal-700" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-slate-900">{s.label}</span>
                      {s.sub && <span className="block truncate text-xs text-slate-500">{s.sub}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {hint && <p className="flex items-center gap-2 border-t border-slate-100 px-3 py-2 text-xs text-slate-500"><Search className="h-3.5 w-3.5 shrink-0" />{hint}</p>}
        </div>
      )}
    </div>
  );
}
