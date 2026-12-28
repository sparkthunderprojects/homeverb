'use client';
import { useMemo, useState } from 'react';

export type SlimArticle = { slug: string; title: string; summary: string; keywords: string; category: string };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/(ing|ed|es|s)$/, ''));

/** Search box for the help centre. Plain word matching over the article titles, summaries and keywords. */
export function HelpSearch({ articles }: { articles: SlimArticle[] }) {
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const ts = norm(q);
    if (!ts.length) return [];
    return articles.map((a) => {
      const t = a.title.toLowerCase(), k = a.keywords.toLowerCase(), s = a.summary.toLowerCase();
      let score = 0;
      for (const w of ts) { if (t.includes(w)) score += 4; if (k.includes(w)) score += 3; if (s.includes(w)) score += 2; }
      return { a, score };
    }).filter((x) => x.score >= 3).sort((x, y) => y.score - x.score).slice(0, 8).map((x) => x.a);
  }, [q, articles]);

  return (
    <div>
      <label htmlFor="help-q" className="sr-only">Search the help centre</label>
      <input id="help-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, for example: photos missing, claim agency, SMS credits" className="w-full border border-white/40 bg-white px-4 py-3 text-base text-slate-900 outline-none focus:border-teal-300" style={{ borderRadius: 3 }} autoComplete="off" />
      {q.trim().length > 1 && (
        <div className="mt-2 border border-slate-200 bg-white text-slate-900" style={{ borderRadius: 3 }}>
          {results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-600">No article matches that. Try fewer or different words, or use the Help button to ask.</p>
          ) : (
            <ul>
              {results.map((a) => (
                <li key={a.slug} className="border-b border-slate-100 last:border-0">
                  <a href={`/360/help/${a.slug}`} className="block px-4 py-3 hover:bg-slate-50"><span className="font-semibold">{a.title}</span><span className="block text-sm text-slate-600">{a.summary}</span></a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
