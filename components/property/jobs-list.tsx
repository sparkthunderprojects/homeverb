'use client';

import { useRef, useState } from 'react';
import type { ReedJob, ReedJobDetail } from '@/lib/reed';

function pay(j: ReedJob) {
  const f = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`;
  if (j.min && j.max && j.min !== j.max) return `${f(j.min)} to ${f(j.max)}`;
  const v = j.max || j.min;
  return v ? f(v) : null;
}

const TYPES: [string, string][] = [['', 'Any type'], ['full', 'Full time'], ['part', 'Part time'], ['permanent', 'Permanent'], ['contract', 'Contract'], ['temp', 'Temporary']];
const PAY: [string, string][] = [['', 'Any pay'], ['20000', '£20k+'], ['30000', '£30k+'], ['40000', '£40k+'], ['60000', '£60k+'], ['80000', '£80k+']];

/** Scrollable, filterable list of Reed jobs near a place, loaded 100 at a time. */
export function JobsList({ place, initial, total: initialTotal, compact }: { place: string; initial: ReedJob[]; total: number; compact?: boolean }) {
  const [jobs, setJobs] = useState(initial);
  const [total, setTotal] = useState(initialTotal);
  const [type, setType] = useState('');
  const [min, setMin] = useState('');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const seq = useRef(0);
  const [open, setOpen] = useState<number | null>(null);
  const [detail, setDetail] = useState<Record<number, ReedJobDetail | 'loading' | 'error'>>({});

  const toggle = async (id: number) => {
    if (open === id) return setOpen(null);
    setOpen(id);
    if (detail[id] && detail[id] !== 'error') return;
    setDetail((d) => ({ ...d, [id]: 'loading' }));
    try {
      const r = await fetch(`/api/jobs/${id}`);
      if (!r.ok) throw new Error();
      const j: ReedJobDetail = await r.json();
      setDetail((d) => ({ ...d, [id]: j }));
    } catch {
      setDetail((d) => ({ ...d, [id]: 'error' }));
    }
  };

  const load = async (f: { type: string; min: string; q: string }, skip: number) => {
    const my = ++seq.current;
    setBusy(true);
    setFailed(false);
    try {
      const p = new URLSearchParams({ location: place, skip: String(skip) });
      if (f.type) p.set('type', f.type);
      if (f.min) p.set('min', f.min);
      if (f.q.trim()) p.set('q', f.q.trim());
      const r = await fetch(`/api/jobs?${p}`);
      const j: { jobs: ReedJob[]; total: number } = await r.json();
      if (my !== seq.current) return;
      if (skip === 0) {
        setJobs(j.jobs || []);
        setTotal(j.total || 0);
      } else if (!j.jobs?.length) setFailed(true);
      else setJobs((cur) => [...cur, ...j.jobs.filter((x) => !cur.some((c) => c.id === x.id))]);
    } catch {
      if (my === seq.current) setFailed(true);
    } finally {
      if (my === seq.current) setBusy(false);
    }
  };
  const apply = (patch: Partial<{ type: string; min: string; q: string }>) => {
    const f = { type, min, q, ...patch };
    setType(f.type);
    setMin(f.min);
    setQ(f.q);
    load(f, 0);
  };
  const sel = 'rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800';

  return (
    <>
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          apply({});
        }}
      >
        <select aria-label="Job type" value={type} onChange={(e) => apply({ type: e.target.value })} className={sel}>
          {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select aria-label="Minimum salary" value={min} onChange={(e) => apply({ min: e.target.value })} className={sel}>
          {PAY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job or skill" aria-label="Job or skill" className={`${sel} min-w-0 flex-1`} />
      </form>
      <p className="mt-2 text-xs text-slate-500" aria-live="polite">{busy && jobs.length === 0 ? 'Loading…' : `${total.toLocaleString('en-GB')} ${total === 1 ? 'job' : 'jobs'}${type || min || q ? ' match' : ''}`}</p>
      <ul className={`mt-1 divide-y divide-slate-100 overflow-y-auto pr-1 ${compact ? 'max-h-80' : 'max-h-96'} ${busy ? 'opacity-60' : ''}`}>
        {jobs.length === 0 && !busy && <li className="py-4 text-sm text-slate-500">No jobs match. Try fewer filters.</li>}
        {jobs.map((j) => {
          const p = pay(j);
          return (
            <li key={j.id} className="py-2 first:pt-0">
              <button type="button" onClick={() => toggle(j.id)} aria-expanded={open === j.id} className="block w-full text-left">
                <span className="text-sm font-semibold text-slate-900 hover:underline">{j.title}</span>
                <span className="block text-xs text-slate-600">
                  {j.employer}
                  {j.location ? ` · ${j.location}` : ''}
                  {p ? ` · ${p}` : ''}
                </span>
              </button>
              {open === j.id && (
                <div className="mt-2 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  {detail[j.id] === 'loading' || !detail[j.id] ? (
                    <p>Loading the job description…</p>
                  ) : detail[j.id] === 'error' ? (
                    <p>The description could not be loaded just now.</p>
                  ) : (
                    (() => {
                      const d = detail[j.id] as ReedJobDetail;
                      const facts = [d.type, d.salary, d.expires ? `closes ${d.expires}` : ''].filter(Boolean).join(' · ');
                      return (
                        <>
                          {facts && <p className="mb-2 font-semibold text-slate-900">{facts}</p>}
                          <div className="max-h-64 overflow-y-auto whitespace-pre-line pr-1">{d.description}</div>
                        </>
                      );
                    })()
                  )}
                  <a href={j.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 inline-block rounded-lg bg-[#124E50] px-3 py-1.5 text-xs font-semibold text-white">
                    Apply on Reed
                  </a>
                </div>
              )}
            </li>
          );
        })}
        {jobs.length > 0 && jobs.length < total && (
          <li className="py-3 text-center">
            <button type="button" onClick={() => load({ type, min, q }, jobs.length)} disabled={busy} className="rounded-lg border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60">
              {busy ? 'Loading…' : `Load more (${(total - jobs.length).toLocaleString('en-GB')} left)`}
            </button>
            {failed && <p className="mt-1 text-[11px] text-slate-500">No more could be loaded just now.</p>}
          </li>
        )}
      </ul>
    </>
  );
}
