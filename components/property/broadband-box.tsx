'use client';

import { useEffect, useState } from 'react';
import { Globe, Video, Tv, Gamepad2, MonitorPlay, DownloadCloud, Users } from 'lucide-react';

type Tier = 'sf' | 'uf' | 'gig';

// Rule-of-thumb uses for a typical household at each speed tier. Not a promise: real speeds depend on the provider, the package and the time of day.
const SUITABLE: Record<Tier, { icon: typeof Globe; label: string }[]> = {
  sf: [
    { icon: Globe, label: 'Web and social' },
    { icon: Video, label: 'Video calls' },
    { icon: Tv, label: 'HD streaming' },
    { icon: Gamepad2, label: 'Online gaming' },
  ],
  uf: [
    { icon: Globe, label: 'Web and social' },
    { icon: Video, label: 'Video calls' },
    { icon: MonitorPlay, label: '4K streaming on several screens' },
    { icon: Gamepad2, label: 'Online gaming' },
    { icon: DownloadCloud, label: 'Big downloads and backups' },
  ],
  gig: [
    { icon: Globe, label: 'Web and social' },
    { icon: Video, label: 'Video calls' },
    { icon: MonitorPlay, label: '4K streaming on several screens' },
    { icon: Gamepad2, label: 'Online gaming' },
    { icon: DownloadCloud, label: 'Huge files and cloud work' },
    { icon: Users, label: 'Many devices at once' },
  ],
};

type Postcode = { sf: number; uf: number; gig: number; under10: number; med: number | null };
type Council = { name: string; sf: number | null; uf: number | null; gig: number | null };

function Bar({ label, hint, pct, tier }: { label: string; hint: string; pct: number; tier: Tier }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-slate-800">{label} <span className="text-xs text-slate-500">{hint}</span></span>
        <span className="font-semibold text-slate-900">{pct}%</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${label}: ${pct} per cent`}>
        <div className="h-full rounded-full bg-teal-600" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </div>
      <ul className="mt-1.5 flex flex-wrap gap-1" aria-label={`${label} is suitable for`}>
        {SUITABLE[tier].map(({ icon: Icon, label: l }) => (
          <li key={l} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700">
            <Icon className="h-3 w-3 text-slate-500" aria-hidden="true" />
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Broadband for a listing: postcode figures (Ofcom 2022 snapshot) and the council area (Ofcom, January 2026, via ONS). Static files, no database. */
export function BroadbandBox({ postcode }: { postcode: string | null | undefined }) {
  const [pc, setPc] = useState<Postcode | null>(null);
  const [council, setCouncil] = useState<Council | null>(null);

  useEffect(() => {
    const compact = (postcode || '').replace(/\s+/g, '').toUpperCase();
    if (compact.length < 5) return;
    let cancelled = false;
    const district = compact.slice(0, -3);
    const inward = compact.slice(-3);

    fetch(`/broadband/${district}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const v = d?.[inward];
        if (!cancelled && v) setPc({ sf: v[0] ?? 0, uf: v[1] ?? 0, gig: v[2] ?? 0, under10: v[3] ?? 0, med: v[4] ?? null });
      })
      .catch(() => undefined);

    Promise.all([
      fetch('/broadband/la.json').then((r) => (r.ok ? r.json() : null)),
      fetch(`https://api.postcodes.io/postcodes/${compact}`).then((r) => r.json()),
    ])
      .then(([la, pj]) => {
        const code = pj?.result?.codes?.admin_district;
        const row = la && code ? la[code] : null;
        if (!cancelled && row) setCouncil({ name: row[0], sf: row[1], uf: row[2], gig: row[3] });
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [postcode]);

  if (!pc && !council) return null;

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5" aria-label="Broadband">
      <h2 className="text-lg font-bold text-slate-900">Broadband</h2>
      <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
        {pc && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">In this postcode</h3>
            <Bar label="Superfast" hint="30 Mbit/s or more" pct={pc.sf} tier="sf" />
            <Bar label="Ultrafast" hint="300 Mbit/s or more" pct={pc.uf} tier="uf" />
            <Bar label="Gigabit" hint="1,000 Mbit/s" pct={pc.gig} tier="gig" />
            {pc.med != null && <p className="text-sm text-slate-700">Typical download speed measured here: about {pc.med} Mbit/s.</p>}
            {pc.under10 > 0 && <p className="text-sm text-amber-700">{pc.under10}% of premises here could not get 10 Mbit/s.</p>}
            <p className="text-[11px] leading-snug text-slate-500">
              Share of homes and businesses in the postcode that can get each speed. Ofcom coverage snapshot of September 2022 and speeds measured in May 2022. Networks have been built since, so it may be better now.
            </p>
          </div>
        )}
        {council && council.sf != null && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Across {council.name}</h3>
            <Bar label="Superfast" hint="30 Mbit/s or more" pct={council.sf} tier="sf" />
            {council.uf != null && <Bar label="Ultrafast" hint="300 Mbit/s or more" pct={council.uf} tier="uf" />}
            {council.gig != null && <Bar label="Gigabit" hint="1,000 Mbit/s" pct={council.gig} tier="gig" />}
            <p className="text-[11px] leading-snug text-slate-500">Share of premises in the council area with fixed-line coverage, Ofcom data for January 2026.</p>
          </div>
        )}
      </div>
      <p className="mt-4 text-xs text-slate-600">
        The uses shown are rules of thumb for a typical household at each speed, not a promise: what you get depends on the provider, the package and the time of day. These are area figures, not a guarantee for this home. To see what each provider offers at an exact address, use{' '}
        <a href="https://checker.ofcom.org.uk/" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">Ofcom&apos;s broadband checker</a>.
      </p>
    </section>
  );
}
