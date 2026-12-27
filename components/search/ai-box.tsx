'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Sparkles } from 'lucide-react';
import { commercialParams, studentParams, type Uni } from '@/lib/ai-search-simple';
import { NL_KEYS, smartParams, type NLParams } from '@/lib/nl-search';

type Kind = 'relocating' | 'commercial' | 'student';
const EXAMPLES: Record<Kind, string[]> = {
  relocating: ['2 bed flat to rent in Leeds under £1,200 pcm', '3 bed house with a garden near Manchester under £350k', 'family home to rent in Bristol'],
  commercial: ['small office to let in Leeds under 1,500 sq ft', 'warehouse for sale near Birmingham over 5,000 sq ft', 'shop to let in Newbury'],
  student: ['room near University of Leeds, bills included, under £150 a week', 'student halls in Manchester with en-suite', 'whole house for 4 near Nottingham'],
};
const PLACEHOLDER: Record<Kind, string> = {
  relocating: 'Describe the home you want, e.g. 2 bed flat to rent in Leeds under £1,200 pcm',
  commercial: 'Describe what you need, e.g. small office to let in Leeds under 1,500 sq ft',
  student: 'Describe what you want, e.g. room near University of Leeds, bills included, under £150 a week',
};

/** The "AI search" tab: type a sentence, we turn it into the filters this search already has. Rules first, nothing guessed. */
export function AiBox({ kind, unis = [], dark = false, defaultType = 'rent' }: { kind: Kind; unis?: Uni[]; dark?: boolean; defaultType?: 'sale' | 'rent' }) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (q: string) => {
    const t = q.trim();
    if (t.length < 3) return;
    setBusy(true);
    try {
      if (kind === 'commercial') { router.push(`/commercial/properties?${commercialParams(t).toString()}`); return; }
      if (kind === 'student') { router.push(`/student/properties?${studentParams(t, unis).toString()}`); return; }
      const r = await smartParams(t, defaultType);
      const p = new URLSearchParams({ relocating: '1' });
      if (r) {
        const np: NLParams = r.params;
        p.set('listing_type', np.listing_type || defaultType);
        for (const k of NL_KEYS) if (k !== 'listing_type' && np[k]) p.set(k, String(np[k]));
        p.set('nl', t.slice(0, 200));
        if (r.notice) p.set('nln', '1');
      } else { p.set('listing_type', defaultType); p.set('location', t); }
      router.push(`/properties?${p.toString()}`);
    } finally { setBusy(false); }
  };
  return (
    <div className="text-left">
      <form onSubmit={(e) => { e.preventDefault(); void run(text); }} className="flex flex-col gap-3 rounded-b-2xl rounded-tr-2xl bg-white p-3 shadow-xl shadow-slate-900/20 sm:flex-row">
        <div className="relative flex-1">
          <Sparkles className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-700" />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={PLACEHOLDER[kind]} aria-label="Describe what you are looking for" maxLength={240} className="w-full rounded-xl border border-slate-200 py-3 pl-12 pr-4 text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10" />
        </div>
        <button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-8 py-3 font-semibold text-white shadow-md transition hover:bg-teal-700 disabled:opacity-80">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Search with AI</button>
      </form>
      <div className={`mt-3 text-center text-sm ${dark ? 'text-white' : 'text-slate-800'}`}>
        <p>Describe what you want in your own words. We turn it into filters you can change afterwards.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {EXAMPLES[kind].map((t) => <button key={t} type="button" onClick={() => { setText(t); void run(t); }} className={`rounded-full px-3 py-1.5 text-xs font-medium ${dark ? 'bg-white/15 text-white backdrop-blur hover:bg-white/25' : 'bg-white/80 text-slate-800 hover:bg-white'}`}>{t}</button>)}
        </div>
      </div>
    </div>
  );
}
