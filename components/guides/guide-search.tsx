'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';

type Item = { slug: string; title: string; category: string };

/** Filters the guide titles already on the page. No network calls. */
export function GuideSearch({ items }: { items: Item[] }) {
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return items.filter((i) => terms.every((t) => i.title.toLowerCase().includes(t))).slice(0, 6);
  }, [q, items]);
  return (
    <div className="relative mt-7 max-w-xl">
      <label htmlFor="guide-q" className="sr-only">Search guides</label>
      <input
        id="guide-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off"
        placeholder="Search guides, for example stamp duty or survey"
        className="h-14 w-full rounded-[3px] border border-teal-900/20 bg-white px-5 text-base text-slate-900 placeholder:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
      />
      {q.trim() && (
        <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-[3px] border border-slate-200 bg-white shadow-lg">
          {results.length === 0 && <li className="px-4 py-3 text-sm text-slate-600">No guides match that. Try one or two words, like “deposit”.</li>}
          {results.map((r) => (
            <li key={r.slug}>
              <Link href={`/guides/${r.slug}`} className="block border-b border-slate-100 px-4 py-3 last:border-0 hover:bg-teal-50">
                <span className="text-xs font-semibold text-teal-700">{r.category}</span>
                <span className="block text-sm font-semibold text-slate-900">{r.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
