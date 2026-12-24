'use client';

import { useEffect, useState } from 'react';

type Rec = {
  n: string; nat: string; p: string; l: string[]; b: number[]; inc: string; note: string; v: string;
  src: [string, string]; pg: string; yoy: number | null;
};

const gbp = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`;

/** Council tax for a listing, from CouncilData (CC BY 4.0). Works for any property with a postcode; highlights the band when the listing (including BLM-feed listings) states one. */
export function CouncilTaxBox({ postcode, band }: { postcode: string | null | undefined; band?: string | null }) {
  const [rec, setRec] = useState<Rec | null>(null);

  useEffect(() => {
    const compact = (postcode || '').replace(/\s+/g, '').toUpperCase();
    if (compact.length < 5) return;
    let cancelled = false;
    Promise.all([
      fetch('/council-tax/index.json').then((r) => (r.ok ? r.json() : null)),
      fetch(`https://api.postcodes.io/postcodes/${compact}`).then((r) => r.json()),
    ])
      .then(([all, pj]) => {
        const code = pj?.result?.codes?.admin_district;
        const row = all && code ? all[code] : null;
        if (!cancelled && row) setRec(row);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [postcode]);

  if (!rec) return null;

  const letter = (band || '').trim().toUpperCase().slice(0, 1);
  const idx = rec.l.indexOf(letter);
  const yours = idx >= 0 ? rec.b[idx] : null;

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5" aria-label="Council tax">
      <h2 className="text-lg font-bold text-slate-900">Council tax</h2>
      {yours != null ? (
        <p className="mt-2 text-slate-800">
          <span className="text-2xl font-bold text-slate-900">around {gbp(yours)}</span> a year, around {gbp(yours / 12)} a month, for Band {letter} in {rec.n}, {rec.p.replace('-', '/')}.
        </p>
      ) : (
        <p className="mt-2 text-sm text-slate-700">
          This listing doesn&apos;t say which band the home is in. Here is what each band pays in {rec.n} for {rec.p.replace('-', '/')}. Ask the agent, or look the address up on the{' '}
          <a href="https://www.tax.service.gov.uk/check-council-tax-band/search" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">government&apos;s council tax band checker</a>.
        </p>
      )}

      {yours != null && <p className="mt-1 text-xs text-slate-500">The band is as stated by the agent in this listing. Check it with the council before you rely on it.</p>}

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[420px] text-center text-sm">
          <thead>
            <tr className="text-xs text-slate-500">
              {rec.l.map((k) => (
                <th key={k} scope="col" className={`px-2 py-1 font-semibold ${k === letter ? 'rounded-t bg-teal-600 text-white' : ''}`}>Band {k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {rec.b.map((v, i) => (
                <td key={rec.l[i]} className={`px-2 py-1.5 ${rec.l[i] === letter ? 'rounded-b bg-teal-50 font-semibold text-slate-900' : 'text-slate-700'}`}>{gbp(v)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-[11px] leading-snug text-slate-500">
        {rec.inc} Parish and town council charges vary within a council area, so these figures are a guide and your bill can differ. A discount or exemption can also change it. Check the exact amount for this address with {rec.n}.
      </p>
      <p className="mt-1 text-[11px] text-slate-500">
        Verified {rec.v}. Source: {rec.src[1] ? <a href={rec.src[1]} target="_blank" rel="noopener noreferrer" className="underline">{rec.src[0] || 'official figures'}</a> : rec.src[0]}.{' '}
        Source: <a href={rec.pg || 'https://councildata.co.uk'} target="_blank" rel="noopener noreferrer" className="underline">CouncilData (councildata.co.uk)</a>.
      </p>
    </section>
  );
}
