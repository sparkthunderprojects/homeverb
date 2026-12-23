'use client';

import { useState } from 'react';
import type { ReedJob } from '@/lib/reed';

function pay(j: ReedJob) {
  const f = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`;
  if (j.min && j.max && j.min !== j.max) return `${f(j.min)} to ${f(j.max)}`;
  const v = j.max || j.min;
  return v ? f(v) : null;
}

/** Scrollable list of every Reed job near a place, loaded 100 at a time. */
export function JobsList({ place, initial, total, compact }: { place: string; initial: ReedJob[]; total: number; compact?: boolean }) {
  const [jobs, setJobs] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const more = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const r = await fetch(`/api/jobs?location=${encodeURIComponent(place)}&skip=${jobs.length}`);
      const j: { jobs: ReedJob[] } = await r.json();
      if (!j.jobs?.length) setFailed(true);
      else setJobs((cur) => [...cur, ...j.jobs.filter((x) => !cur.some((c) => c.id === x.id))]);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ul className={`mt-3 divide-y divide-slate-100 overflow-y-auto pr-1 ${compact ? 'max-h-80' : 'max-h-96'}`}>
        {jobs.map((j) => {
          const p = pay(j);
          return (
            <li key={j.id} className="py-2 first:pt-0">
              <a href={j.url} target="_blank" rel="noopener noreferrer nofollow" className="text-sm font-semibold text-slate-900 hover:underline">
                {j.title}
              </a>
              <p className="text-xs text-slate-600">
                {j.employer}
                {j.location ? ` · ${j.location}` : ''}
                {p ? ` · ${p}` : ''}
              </p>
            </li>
          );
        })}
        {jobs.length < total && (
          <li className="py-3 text-center">
            <button type="button" onClick={more} disabled={busy} className="rounded-lg border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60">
              {busy ? 'Loading…' : `Load more (${(total - jobs.length).toLocaleString('en-GB')} left)`}
            </button>
            {failed && <p className="mt-1 text-[11px] text-slate-500">No more could be loaded just now.</p>}
          </li>
        )}
      </ul>
    </>
  );
}
