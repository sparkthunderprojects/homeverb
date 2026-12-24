'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Check, Minus } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { MUST_OPTIONS, scoreListings, type MatchPrefs, type MatchRow, type Scored } from '@/lib/match';
import { formatPrice } from '@/lib/property-utils';
import { SaveButton } from '@/components/property/saved-provider';

const TYPES = [['detached', 'Detached'], ['semi-detached', 'Semi-detached'], ['terraced', 'Terraced'], ['flat', 'Flat'], ['bungalow', 'Bungalow']];

export function MatchQuiz() {
  const [p, setP] = useState<MatchPrefs>({ mode: 'sale', location: '', budget: null, minBeds: null, types: [], musts: [], priority: 'balanced' });
  const [results, setResults] = useState<Scored[] | null>(null);
  const [loading, setLoading] = useState(false);

  const toggle = (k: 'types' | 'musts', v: string) => setP((s) => ({ ...s, [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] }));
  const chip = (on: boolean) => `rounded-full border px-3.5 py-2 text-sm font-medium transition ${on ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400'}`;

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data } = await createSupabaseBrowserClient()
      .from('properties')
      .select('id,title,description,listing_type,price,display_price,bedrooms,bathrooms,property_type,town,postcode,floor_area_sqm,chain_free,new_home,previous_price,created_at,features,property_images(url,position),agents:agency_id!inner(status)')
      .eq('agents.status', 'approved')
      .eq('market', 'residential')
      .neq('status', 'withdrawn')
      .limit(300);
    setResults(scoreListings((data || []) as unknown as MatchRow[], p).slice(0, 12));
    setLoading(false);
    setTimeout(() => document.getElementById('matches')?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  const budgets = p.mode === 'sale' ? [150000, 250000, 350000, 500000, 750000, 1000000] : [700, 1000, 1500, 2000, 3000];
  const block = 'rounded-2xl border border-slate-200 bg-white p-5';
  const h = 'mb-3 text-sm font-semibold text-slate-900';

  return (
    <div>
      <form onSubmit={run} className="space-y-4">
        <div className={block}>
          <p className={h}>I want to</p>
          <div className="flex gap-2">
            <button type="button" className={chip(p.mode === 'sale')} onClick={() => setP({ ...p, mode: 'sale', budget: null })}>Buy</button>
            <button type="button" className={chip(p.mode === 'rent')} onClick={() => setP({ ...p, mode: 'rent', budget: null })}>Rent</button>
          </div>
        </div>
        <div className={block}>
          <p className={h}>{p.mode === 'sale' ? 'My budget' : 'My monthly rent budget'}</p>
          <div className="flex flex-wrap gap-2">
            {budgets.map((b) => <button type="button" key={b} className={chip(p.budget === b)} onClick={() => setP({ ...p, budget: p.budget === b ? null : b })}>Up to £{b.toLocaleString()}</button>)}
          </div>
        </div>
        <div className={block}>
          <p className={h}>Bedrooms</p>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} className={chip(p.minBeds === n)} onClick={() => setP({ ...p, minBeds: p.minBeds === n ? null : n })}>{n}+</button>)}
          </div>
        </div>
        <div className={block}>
          <p className={h}>Where?</p>
          <input value={p.location} onChange={(e) => setP({ ...p, location: e.target.value })} placeholder="Town or postcode (optional)" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600" />
        </div>
        <div className={block}>
          <p className={h}>Property type</p>
          <div className="flex flex-wrap gap-2">{TYPES.map(([v, l]) => <button type="button" key={v} className={chip(p.types.includes(v))} onClick={() => toggle('types', v)}>{l}</button>)}</div>
        </div>
        <div className={block}>
          <p className={h}>Must-haves</p>
          <div className="flex flex-wrap gap-2">{MUST_OPTIONS.map((m) => <button type="button" key={m.key} className={chip(p.musts.includes(m.key))} onClick={() => toggle('musts', m.key)}>{m.label}</button>)}</div>
        </div>
        <div className={block}>
          <p className={h}>What matters most?</p>
          <div className="flex flex-wrap gap-2">
            {([['balanced', 'A bit of everything'], ['value', 'Best value'], ['space', 'Most space'], ['newest', 'Newest listings']] as const).map(([v, l]) => (
              <button type="button" key={v} className={chip(p.priority === v)} onClick={() => setP({ ...p, priority: v })}>{l}</button>
            ))}
          </div>
        </div>
        <button disabled={loading} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#124E50] px-6 py-3.5 text-base font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-60 sm:w-auto">
          <Sparkles className="h-5 w-5" /> {loading ? 'Matching…' : 'Show my matches'}
        </button>
      </form>

      {results && (
        <section id="matches" className="mt-10 scroll-mt-20">
          <h2 className="text-xl font-bold text-slate-900">{results.length ? 'Your best matches' : 'No homes to match yet'}</h2>
          <p className="mt-1 text-sm text-slate-500">Scores add up your budget, bedrooms, type, area and must-haves against each listing. Anything we couldn&apos;t confirm from the listing counts against it.</p>
          <div className="mt-4 space-y-4">
            {results.map(({ row, score, reasons, gaps }) => {
              const img = row.property_images?.slice().sort((a, b) => a.position - b.position)[0]?.url;
              const tone = score >= 80 ? 'bg-emerald-600' : score >= 60 ? 'bg-teal-600' : score >= 40 ? 'bg-amber-500' : 'bg-slate-500';
              return (
                <div key={row.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:flex-row">
                  <Link href={`/properties/${row.id}`} className="relative block h-48 shrink-0 bg-slate-100 sm:h-auto sm:w-64">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {img && <img src={img} alt={row.title || 'Property'} className="h-full w-full object-cover" loading="lazy" />}
                    <span className={`absolute left-3 top-3 rounded-lg px-2.5 py-1 text-sm font-bold text-white shadow ${tone}`}>{score}% match</span>
                  </Link>
                  <div className="flex-1 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xl font-bold text-slate-900">{formatPrice(row)}</p>
                        <Link href={`/properties/${row.id}`} className="text-sm font-semibold text-slate-800 hover:text-teal-700">{row.title}</Link>
                        <p className="text-xs text-slate-500">{[row.bedrooms != null ? `${row.bedrooms} bed` : null, row.property_type, row.town, row.postcode].filter(Boolean).join(' · ')}</p>
                      </div>
                      <SaveButton id={row.id} />
                    </div>
                    <ul className="mt-3 flex flex-wrap gap-1.5">
                      {reasons.slice(0, 6).map((r) => <li key={r} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"><Check className="h-3 w-3" />{r}</li>)}
                      {gaps.slice(0, 3).map((g) => <li key={g} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"><Minus className="h-3 w-3" />{g}</li>)}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
