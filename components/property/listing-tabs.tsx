'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export type ListingTab = { id: string; label: string; content: ReactNode; /** Lay the boxes out two across on wide screens. Each child decides its own span. */ twoCol?: boolean };

/** Tabbed sections on a listing. Every panel is rendered into the page (hidden when not selected) so search engines and print still get all of it; the hash keeps a tab linkable. */
export function ListingTabs({ tabs }: { tabs: ListingTab[] }) {
  const [active, setActive] = useState(tabs[0].id);
  const bar = useRef<HTMLDivElement>(null);
  const ids = tabs.map((t) => t.id).join(',');

  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.replace('#', '');
      if (ids.split(',').includes(h)) setActive(h);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [ids]);

  const pick = useCallback((id: string) => {
    setActive(id);
    try { window.history.replaceState(null, '', `#${id}`); } catch { /* ignore */ }
    const el = bar.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' });
    window.dispatchEvent(new Event('resize')); // lets maps and charts in a newly shown tab size themselves
  }, []);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].id;
    pick(n);
    document.getElementById(`tab-${n}`)?.focus();
  };

  return (
    <div>
      <div ref={bar} className="sticky top-14 z-30 scroll-mt-16 print:hidden">
        <div role="tablist" aria-label="Listing sections" className="flex overflow-x-auto rounded-xl border border-slate-200 bg-white px-2 shadow-sm [scrollbar-width:none]">
          {tabs.map((t, i) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={active === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={active === t.id ? 0 : -1}
              onClick={() => pick(t.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={`-mb-px whitespace-nowrap border-b-[3px] px-4 py-3.5 text-sm font-semibold transition-colors sm:px-5 ${active === t.id ? 'border-teal-700 text-teal-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {tabs.map((t) => (
        <div key={t.id} id={`panel-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} hidden={active !== t.id} className={`mt-6 gap-6 print:!block [&>*]:!mt-0 print:[&>*]:!mb-6 ${active !== t.id ? 'hidden' : t.twoCol ? 'grid grid-cols-1 xl:grid-cols-2 xl:[&>div>section]:h-full' : 'flex flex-col'}`}>
          {t.content}
        </div>
      ))}
    </div>
  );
}
