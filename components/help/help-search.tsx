'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HELP_CATEGORIES } from '@/lib/help/types';

export type SlimArticle = { slug: string; title: string; summary: string; keywords: string; category: string };

const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'is', 'are', 'my', 'me', 'i', 'we', 'it', 'how', 'do', 'does', 'can', 'what', 'why', 'where', 'when', 'with']);
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, '');
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
const catLabel = (k: string) => HELP_CATEGORIES.find((c) => c.key === k)?.label ?? '';

/** Show the title with the letters the person has typed in bold. */
function Highlight({ text, terms }: { text: string; terms: string[] }) {
  const lower = text.toLowerCase();
  const marks: [number, number][] = [];
  for (const t of terms) {
    if (!t) continue;
    let i = lower.indexOf(t);
    while (i !== -1) { marks.push([i, i + t.length]); i = lower.indexOf(t, i + t.length); }
  }
  if (!marks.length) return <>{text}</>;
  marks.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const m of marks) {
    const last = merged[merged.length - 1];
    if (last && m[0] <= last[1]) last[1] = Math.max(last[1], m[1]); else merged.push([m[0], m[1]]);
  }
  const out: JSX.Element[] = [];
  let pos = 0;
  merged.forEach(([a, b], n) => {
    if (a > pos) out.push(<span key={`p${n}`}>{text.slice(pos, a)}</span>);
    out.push(<b key={`b${n}`} className="font-semibold text-slate-900">{text.slice(a, b)}</b>);
    pos = b;
  });
  if (pos < text.length) out.push(<span key="end">{text.slice(pos)}</span>);
  return <>{out}</>;
}

/**
 * Search box for the help centre with predictive suggestions. Plain word matching over the article titles,
 * summaries and keywords, in the browser: no AI, no database. The last word typed matches as a prefix,
 * so "photo" already suggests the photo articles. Arrow keys move through the list, Enter opens one.
 */
export function HelpSearch({ articles, size = 'large' }: { articles: SlimArticle[]; size?: 'large' | 'normal' }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);

  const typing = q.trim().length > 0;
  const terms = useMemo(() => {
    const ws = words(q).filter((w) => !STOP.has(w));
    return ws;
  }, [q]);

  const results = useMemo(() => {
    if (!terms.length) return articles.slice(0, 6);
    const endsWithSpace = /\s$/.test(q);
    return articles.map((a) => {
      const t = words(a.title), k = words(a.keywords), s = words(a.summary);
      let score = 0, matched = 0;
      terms.forEach((w, i) => {
        const isLast = i === terms.length - 1 && !endsWithSpace;
        const st = stem(w);
        const hit = (list: string[]) => list.some((x) => (isLast ? x.startsWith(w) || x.startsWith(st) : x === w || stem(x) === st));
        let m = false;
        if (hit(t)) { score += 4; m = true; }
        if (hit(k)) { score += 3; m = true; }
        if (hit(s)) { score += 1; m = true; }
        if (m) matched++;
      });
      if (matched < terms.length && matched === 0) return { a, score: 0 };
      return { a, score: score + matched * 2 - (terms.length - matched) * 3 };
    }).filter((x) => x.score >= 3).sort((x, y) => y.score - x.score).slice(0, 7).map((x) => x.a);
  }, [q, terms, articles]);

  useEffect(() => { setActive(-1); }, [q]);
  useEffect(() => {
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, []);

  const go = (slug: string) => { window.location.href = `/360/help/${slug}`; };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => (results.length ? (i + 1) % results.length : -1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (results.length ? (i <= 0 ? results.length - 1 : i - 1) : -1)); }
    else if (e.key === 'Enter') { const pick = results[active >= 0 ? active : 0]; if (pick && (typing || active >= 0)) { e.preventDefault(); go(pick.slug); } }
    else if (e.key === 'Escape') { setOpen(false); }
  };

  const big = size === 'large';
  const showList = open && (typing || articles.length > 0);

  return (
    <div ref={box} className="relative">
      <label htmlFor="help-q" className="sr-only">Search the help centre</label>
      <div className={`flex items-center border bg-white shadow-lg ${big ? 'border-white' : 'border-slate-300'}`} style={{ borderRadius: 4 }}>
        <svg aria-hidden viewBox="0 0 24 24" className={`ml-4 shrink-0 text-slate-500 ${big ? 'h-6 w-6' : 'h-5 w-5'}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input
          id="help-q" role="combobox" aria-expanded={showList} aria-controls="help-suggest" aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `help-s-${active}` : undefined}
          value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
          placeholder="Search for an answer, for example: photos, claim agency, SMS credits"
          className={`w-full bg-transparent px-3 text-slate-900 outline-none placeholder:text-slate-500 ${big ? 'py-4 text-lg' : 'py-3 text-base'}`}
          autoComplete="off" spellCheck={false}
        />
        {typing && <button type="button" onClick={() => { setQ(''); setOpen(true); }} className="mr-3 shrink-0 px-2 py-1 text-sm text-slate-600 hover:text-slate-900" aria-label="Clear search">Clear</button>}
      </div>
      {showList && (
        <div id="help-suggest" role="listbox" className="absolute left-0 right-0 top-full z-30 mt-1 max-h-[420px] overflow-y-auto border border-slate-200 bg-white text-left text-slate-900 shadow-xl" style={{ borderRadius: 4 }}>
          {!typing && <p className="border-b border-slate-100 px-4 py-2 text-xs font-medium text-slate-500">Start here</p>}
          {typing && results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-600">No article matches that. Try fewer or different words, or use the Help and support button to ask.</p>
          ) : (
            <ul>
              {results.map((a, i) => (
                <li key={a.slug} id={`help-s-${i}`} role="option" aria-selected={i === active} className={`border-b border-slate-100 last:border-0 ${i === active ? 'bg-teal-50' : ''}`}>
                  <a href={`/360/help/${a.slug}`} onMouseEnter={() => setActive(i)} className="flex items-baseline justify-between gap-4 px-4 py-2.5 hover:bg-teal-50">
                    <span className="min-w-0">
                      <span className="block text-[15px] text-slate-700"><Highlight text={a.title} terms={terms} /></span>
                      <span className="block truncate text-sm text-slate-500">{a.summary}</span>
                    </span>
                    <span className="hidden shrink-0 text-xs text-slate-500 sm:block">{catLabel(a.category)}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
