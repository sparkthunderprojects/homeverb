'use client';

import { useState } from 'react';
import Link from 'next/link';
import { nearestPlaces } from '@/lib/places';
import { idFromSlug } from '@/lib/schools';

/** Find a school by its postcode, so its staff can reach the claim page. Uses the static school files and postcodes.io. */
export function SchoolFinder() {
  const [pc, setPc] = useState('');
  const [rows, setRows] = useState<{ name: string; id: string; detail: string }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    setRows(null);
    try {
      const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(pc.replace(/\s+/g, ''))}`);
      const j: any = await r.json();
      if (!j?.result) throw new Error('We could not find that postcode.');
      const found = await nearestPlaces('schools', j.result.latitude, j.result.longitude, 12, 3);
      setRows(found.map(({ place }) => ({ name: place.name, id: idFromSlug(place.href || '') || '', detail: place.detail })).filter((x) => x.id));
    } catch (e: any) {
      setErr(e.message || 'Something went wrong. Try again.');
    }
    setBusy(false);
  };

  return (
    <div className="mt-4">
      <form onSubmit={go} className="flex gap-2">
        <input value={pc} onChange={(e) => setPc(e.target.value)} placeholder="Your school's postcode" aria-label="School postcode" className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600" required />
        <button disabled={busy} className="rounded-lg bg-[#124E50] px-5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Looking…' : 'Find my school'}</button>
      </form>
      {err && <p className="mt-3 text-sm text-red-700">{err}</p>}
      {rows && !rows.length && <p className="mt-3 text-sm text-slate-600">No schools found within 3 miles of that postcode.</p>}
      {rows && rows.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-200 border border-slate-200 bg-white">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/for-schools/${r.id}`} className="block px-4 py-3 hover:bg-slate-50">
                <span className="block text-sm font-semibold text-teal-800">{r.name}</span>
                <span className="block text-xs text-slate-500">{r.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
