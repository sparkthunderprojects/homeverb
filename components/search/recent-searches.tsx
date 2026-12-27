'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

type Item = { title: string; sub: string; href: string };
const KEY = 'hv_recent_searches';

/** The last few searches, kept on this device only (nothing is sent to us). */
export function RecentSearches({ current }: { current: Item }) {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    try {
      const old: Item[] = JSON.parse(localStorage.getItem(KEY) || '[]').filter((i: Item) => i && i.href && i.title);
      setItems(old.filter((i) => i.href !== current.href).slice(0, 3));
      const next = [current, ...old.filter((i) => i.href !== current.href)].slice(0, 6);
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch { /* storage blocked: show nothing */ }
  }, [current.href]); // eslint-disable-line react-hooks/exhaustive-deps

  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-base font-bold text-slate-900">Your search history</h3>
      <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="group flex items-center justify-between gap-3 py-3">
              <span>
                <span className="block text-sm font-semibold text-teal-800 underline underline-offset-2">{i.title}</span>
                <span className="block text-sm text-slate-600">{i.sub}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-teal-700" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-500">Kept on this device only.</p>
    </div>
  );
}
