export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { CommercialCard, COMMERCIAL_CARD_COLS, type CommercialCardData } from '@/components/commercial/commercial-card';
import { COMMERCIAL_USES } from '@/lib/commercial';
import { AiBox } from '@/components/search/ai-box';
import { Building2, Store, Warehouse, UtensilsCrossed, Stethoscope, Sprout, Layers, Boxes } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Commercial property for sale and to let | Homeverb',
  description: 'Offices, shops, warehouses and more for sale and to let. Search by use and size in sq ft, priced per sq ft, and find a commercial agent.',
};

const ICONS: Record<string, any> = { office: Building2, retail: Store, industrial: Warehouse, leisure: UtensilsCrossed, medical: Stethoscope, land: Sprout, mixed: Layers, other: Boxes };
const input = 'h-12 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15';

export default async function CommercialHome({ searchParams }: { searchParams: { [k: string]: string | undefined } }) {
  const ai = searchParams.ai === '1';
  const rent = searchParams.listing_type === 'rent';
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('properties')
    .select(COMMERCIAL_CARD_COLS)
    .eq('market', 'commercial')
    .eq('status', 'available')
    .eq('agents.status', 'approved')
    .order('created_at', { ascending: false })
    .limit(4);
  const latest = (data || []) as unknown as CommercialCardData[];
  const lt = rent ? 'rent' : 'sale';

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav wide />
      <section
        aria-label="Search commercial property"
        className="relative flex min-h-[520px] items-center justify-center bg-[#124E50] bg-cover bg-center px-4 py-14 text-center text-white sm:min-h-[600px]"
        style={{ backgroundImage: "url('/commercial-hero.webp')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d3a3c]/85 via-[#0d3a3c]/80 to-[#0d3a3c]/90" aria-hidden />
        <div className="relative z-10 mx-auto w-full max-w-[1440px]">
          <div className="inline-flex rounded-xl bg-white/10 p-1 text-sm font-semibold backdrop-blur">
            <Link href="/commercial" className={`rounded-lg px-4 py-2 ${!rent && !ai ? 'bg-white text-teal-800' : 'text-white/90'}`}>For sale</Link>
            <Link href="/commercial?listing_type=rent" className={`rounded-lg px-4 py-2 ${rent && !ai ? 'bg-white text-teal-800' : 'text-white/90'}`}>To let</Link>
            <Link href="/commercial?ai=1" className={`rounded-lg px-4 py-2 ${ai ? 'bg-white text-teal-800' : 'text-white/90'}`}>AI search</Link>
          </div>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:text-5xl md:text-6xl">Commercial property for sale and to let</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white drop-shadow sm:text-xl">Offices, shops, warehouses and more, listed by agents. Priced the way you compare them: per sq ft.</p>
          {ai ? <div className="mx-auto mt-7 max-w-4xl"><AiBox kind="commercial" dark /></div> : <form action="/commercial/properties" className="mx-auto mt-7 grid max-w-6xl gap-2 rounded-xl bg-white p-3 text-left sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1.2fr_1fr_1fr_auto]">
            <input type="hidden" name="listing_type" value={lt} />
            <input name="location" placeholder="Town, postcode or area" aria-label="Location" className={input} />
            <select name="use" aria-label="Use" className={input}><option value="">Any use</option>{COMMERCIAL_USES.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}</select>
            <input name="min_sqft" type="number" min={0} placeholder="Min sq ft" aria-label="Minimum size in square feet" className={input} />
            <input name="max_sqft" type="number" min={0} placeholder="Max sq ft" aria-label="Maximum size in square feet" className={input} />
            <button className="h-12 rounded-lg bg-[#124E50] px-8 text-sm font-semibold text-white hover:opacity-90">Search</button>
          </form>}
        </div>
      </section>

      <div className="mx-auto mt-6 max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4 lg:grid-cols-8">
          {COMMERCIAL_USES.map((u) => {
            const Icon = ICONS[u.value] || Boxes;
            return (
              <Link key={u.value} href={`/commercial/properties?listing_type=${lt}&use=${u.value}`} className="flex flex-col items-center gap-1.5 rounded-lg p-3 text-center text-sm font-semibold text-slate-800 hover:bg-teal-50 hover:text-teal-800">
                <Icon className="h-6 w-6 text-teal-700" />{u.label}
              </Link>
            );
          })}
        </div>

        <h2 className="mb-4 mt-10 text-xl font-bold text-slate-900">Just added</h2>
        {latest.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{latest.map((p) => <CommercialCard key={p.id} p={p} />)}</div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            Commercial listings are being added by agents now. <Link href="/commercial/agents" className="font-semibold text-teal-700 hover:underline">Find a commercial agent</Link> to ask what is coming up.
          </div>
        )}

        <div className="mb-12 mt-10 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-[#0b5d57] p-7 text-white">
            <h2 className="text-xl font-bold">Find a commercial agent</h2>
            <p className="mt-2 text-sm text-white/90">Search by use, service and area: sales, lettings, rent reviews and lease renewals, valuations and investment.</p>
            <Link href="/commercial/agents" className="mt-4 inline-block rounded-lg bg-white px-4 py-2 text-sm font-semibold text-teal-800">Search commercial agents</Link>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-7">
            <h2 className="text-xl font-bold text-slate-900">Are you a commercial agent?</h2>
            <p className="mt-2 text-sm text-slate-600">List your properties and appear in the commercial agent search. Add listings by hand or upload by feed.</p>
            <Link href="/360/agents" className="mt-4 inline-block rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white">List your properties</Link>
          </div>
        </div>
      </div>
      <PublicFooter />
    </div>
  );
}
