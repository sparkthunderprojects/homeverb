'use client';

import { useState } from 'react';

type F = { price: string | null; condition: string | null; interest: string | null; notes: string | null; created_at: string };
const PRICE: Record<string, string> = { too_high: 'felt the price was too high', about_right: 'thought the price about right', good_value: 'thought it good value' };
const COND: Record<string, string> = { needs_work: 'needs work', fair: 'fair', good: 'good', excellent: 'excellent' };
const INTEREST: Record<string, string> = { none: 'not interested', maybe: 'maybe', keen: 'keen', very_keen: 'very keen' };

function count(list: F[], key: 'price' | 'condition' | 'interest', map: Record<string, string>) {
  const n: Record<string, number> = {};
  list.forEach((f) => { const v = f[key]; if (v) n[v] = (n[v] || 0) + 1; });
  return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, c]) => ({ k, c, label: map[k] || k }));
}

/** Plain text for the vendor. No buyer names, only counts and anonymous comments. */
export function vendorText(label: string, list: F[]) {
  const n = list.length;
  const lines = [`Viewing feedback for ${label}`, `${n} viewing${n === 1 ? '' : 's'} with feedback logged.`];
  const price = count(list, 'price', PRICE);
  if (price.length) lines.push('Price: ' + price.map((x) => `${x.c} ${x.label}`).join(', ') + '.');
  const cond = count(list, 'condition', COND);
  if (cond.length) lines.push('Condition: ' + cond.map((x) => `${x.c} said ${x.label}`).join(', ') + '.');
  const int = count(list, 'interest', INTEREST);
  if (int.length) lines.push('Interest: ' + int.map((x) => `${x.c} ${x.label}`).join(', ') + '.');
  const notes = list.filter((f) => f.notes).slice(0, 5).map((f) => `- ${f.notes}`);
  if (notes.length) lines.push('Comments:', ...notes);
  return lines.join('\n');
}

export function FeedbackSummary({ groups }: { groups: { id: string; label: string; list: F[] }[] }) {
  const [done, setDone] = useState('');
  const copy = async (id: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setDone(id); setTimeout(() => setDone(''), 2000); } catch { setDone('fail'); }
  };
  if (groups.length === 0) return <p className="rounded-[3px] border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">No feedback yet. After a viewing, open it in the calendar and log how it went.</p>;
  return (
    <ul className="space-y-3">
      {groups.map((g) => {
        const text = vendorText(g.label, g.list);
        return (
          <li key={g.id} className="rounded-[3px] border border-slate-200 bg-white p-4 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <b className="text-slate-900">{g.label}</b>
              <button type="button" onClick={() => copy(g.id, text)} className="rounded-[3px] bg-[#124E50] px-3 py-1.5 text-xs font-semibold text-white">{done === g.id ? 'Copied' : 'Copy vendor update'}</button>
            </div>
            <pre className="mt-2 whitespace-pre-wrap font-sans text-slate-700">{text}</pre>
            {done === 'fail' && <p role="alert" className="mt-1 text-xs text-red-700">Your browser blocked copying. Select the text above instead.</p>}
          </li>
        );
      })}
    </ul>
  );
}
