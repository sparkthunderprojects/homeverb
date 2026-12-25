'use client';
import { useState } from 'react';

type Issue = { level: 'error' | 'warning' | 'info'; text: string; fix?: string; examples?: string[] };
type Report = { ok?: boolean; error?: string; properties?: number; sales?: number; lettings?: number; statuses?: Record<string, number>; photos?: { webAddresses: number; fromZip: number; missing: number }; fieldsRead?: string[]; issues?: Issue[] };

const TONE = { error: 'text-red-700', warning: 'text-amber-700', info: 'text-slate-500' } as const;
const LABEL = { error: 'Problem', warning: 'Check', info: 'Note' } as const;

/** Checks a feed file without sending it. Nothing is saved or published. */
export function FeedChecker() {
  const [busy, setBusy] = useState(false);
  const [rep, setRep] = useState<Report | null>(null);
  const [name, setName] = useState('');

  async function run(file: File | undefined) {
    if (!file) return;
    setBusy(true); setRep(null); setName(file.name);
    try {
      const form = new FormData();
      form.append('file', file);
      const r = await fetch('/api/feed-check', { method: 'POST', body: form });
      setRep((await r.json().catch(() => null)) || { error: 'The check failed. Try again.' });
    } catch { setRep({ error: 'The file could not be sent. Check your connection and try again.' }); }
    setBusy(false);
  }

  const issues = rep?.issues || [];
  return (
    <div className="border border-slate-200 bg-white p-5" style={{ borderRadius: 3 }}>
      <p className="font-semibold text-slate-900">Check a file without sending it</p>
      <p className="mt-1 text-sm text-slate-600">Choose a .blm file, or a .zip with the .blm and photos (up to 25 MB). Homeverb reads it the way the real import does and lists anything that would go wrong. <b>Nothing is saved or published.</b></p>
      <label className={`mt-3 inline-flex cursor-pointer bg-[#124E50] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d3a3c] ${busy ? 'pointer-events-none opacity-50' : ''}`} style={{ borderRadius: 3 }}>
        {busy ? 'Checking…' : 'Choose a file to check'}
        <input type="file" accept=".blm,.zip,.txt" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; run(f); }} />
      </label>
      {rep?.error && <p className="mt-4 text-sm text-red-700">{rep.error}</p>}
      {rep && !rep.error && (
        <div className="mt-4 text-sm text-slate-700">
          <p className={`font-semibold ${rep.ok ? 'text-emerald-700' : 'text-red-700'}`}>{rep.ok ? 'This file can be imported.' : 'This file would not import correctly.'} <span className="font-normal text-slate-500">{name}</span></p>
          <p className="mt-1">
            {rep.properties} {rep.properties === 1 ? 'property' : 'properties'} found ({rep.sales} for sale, {rep.lettings} to let).
            {rep.statuses && <> {rep.statuses.available} available, {rep.statuses.under_offer} under offer, {rep.statuses.let} let, {rep.statuses.withdrawn} taken off.</>}
            {rep.photos && <> Photos: {rep.photos.webAddresses} web addresses, {rep.photos.fromZip} in the zip{rep.photos.missing ? `, ${rep.photos.missing} not found` : ''}.</>}
          </p>
          <p className="mt-1 text-slate-500">If you send this as a real file, properties for this agency that are not in it are taken off Homeverb.</p>
          {issues.length === 0 && <p className="mt-3 text-emerald-700">Nothing to fix.</p>}
          <ul className="mt-3 divide-y divide-slate-100 border-y border-slate-100">
            {issues.map((i, k) => (
              <li key={k} className="py-2.5">
                <p><b className={TONE[i.level]}>{LABEL[i.level]}.</b> {i.text}</p>
                {i.fix && <p className="text-slate-600">{i.fix}</p>}
                {i.examples && i.examples.length > 0 && <p className="text-xs text-slate-500">For example: {i.examples.join(', ')}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
