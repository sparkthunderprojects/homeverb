export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { ArrowRight, Calculator, Building2, Sparkles, Landmark, MapPin, Heart } from 'lucide-react';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { HeroSearch } from '@/components/home/hero-search';
import { HomeGuides } from '@/components/home/guides-section';
import { PropertyCard, type PropertyCardData } from '@/components/property/property-card';

export default async function HomePage() {
  const supabase = createPublicClient();
  const latestQ = supabase
    .from('properties')
    .select(`id, listing_type, status, price, display_price, title, description, address_line_1, town, postcode, bedrooms, bathrooms, floor_area_sqm, property_type, latitude, longitude, created_at, price_qualifier, chain_free, new_home, previous_price, reduced_at, tenure, reception_rooms, open_house_start, open_house_end, property_images (url, position), agents:agency_id!inner (name, phone, email, status, logo_url)`)
    .eq('agents.status', 'approved')
    .eq('market', 'residential')
    .neq('status', 'withdrawn')
    .order('created_at', { ascending: false })
    .limit(6);
  const townsQ = supabase.from('properties').select('town, agents:agency_id!inner(status)').eq('market', 'residential').eq('agents.status', 'approved').neq('status', 'withdrawn').not('town', 'is', null).limit(500);
  const countQ = supabase.from('agency_directory_public').select('id', { count: 'exact', head: true });
  const guidesQ = supabase.from('articles').select('slug,title,category,cover_url,checked_on').eq('status', 'published').limit(100);
  const [{ data }, { data: towns }, { count: agencyCount }, { data: guideRows }] = await Promise.all([latestQ, townsQ, countQ, guidesQ]);
  const latest: PropertyCardData[] = (data || []).map((p: any) => ({ ...p, images: p.property_images || [], agency_name: p.agents?.name, agency_logo: p.agents?.logo_url, agency_phone: p.agents?.phone, agency_email: p.agents?.email }));

  const tally = new Map<string, number>();
  (towns || []).forEach((r: any) => tally.set(r.town, (tally.get(r.town) || 0) + 1));
  const areas = Array.from(tally.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);


  const chips: [string, string][] = [['Chain free', '/properties?chain_free=1'], ['New homes', '/properties?new_home=1'], ['Reduced', '/properties?reduced=1'], ['With a garden', '/properties?keywords=garden'], ['To rent', '/properties?listing_type=rent'], ['House prices', '/house-prices']];

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />

      <section
        aria-label="Search homes"
        className="relative z-20 flex min-h-[560px] items-center justify-center bg-[#124E50] bg-cover bg-center px-4 py-16 text-center text-white sm:min-h-[640px]"
        style={{ backgroundImage: "url('/home-hero.webp')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d3a3c]/75 via-[#0d3a3c]/70 to-[#0d3a3c]/85" aria-hidden />
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <h1 className="text-4xl font-extrabold tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:text-5xl md:text-6xl">Find the home that fits your life</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white drop-shadow sm:text-xl">Search homes to buy and rent, check what you can afford, and find an estate agent near you.</p>
          <HeroSearch />
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {chips.map(([l, h]) => (
              <Link key={l} href={h} className="rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/25">{l}</Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          <Link href="/match" className="group rounded-2xl bg-gradient-to-br from-teal-600 to-[#124E50] p-6 text-white shadow-sm transition hover:shadow-lg md:col-span-1">
            <Sparkles className="h-7 w-7" />
            <h2 className="mt-3 text-xl font-bold">Not sure where to start?</h2>
            <p className="mt-1 text-sm text-teal-50">Tell us your budget and must-haves. We rank homes by how well they fit and say why.</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">Take the match quiz <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
          </Link>
          <Link href="/mortgage-calculator" className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
            <Calculator className="h-7 w-7 text-teal-700" />
            <h2 className="mt-3 text-xl font-bold text-slate-900">What can you afford?</h2>
            <p className="mt-1 text-sm text-slate-600">Estimate monthly payments and stamp duty before you view.</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700">Mortgage calculator <ArrowRight className="h-4 w-4" /></span>
          </Link>
          <Link href="/estate-agents" className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
            <Building2 className="h-7 w-7 text-teal-700" />
            <h2 className="mt-3 text-xl font-bold text-slate-900">Find an estate agent</h2>
            <p className="mt-1 text-sm text-slate-600">Search {agencyCount ? `${agencyCount.toLocaleString()} agents` : 'agents'} across the UK by name, town or postcode.</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700">Search agents <ArrowRight className="h-4 w-4" /></span>
          </Link>
        </div>
      </section>

      {latest.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Just added</h2>
            <Link href="/properties" className="text-sm font-semibold text-teal-700 hover:underline">See all homes</Link>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">{latest.map((p) => <PropertyCard key={p.id} property={p} stacked />)}</div>
        </section>
      )}

      <HomeGuides list={(guideRows || []) as any[]} />

      {areas.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">Popular areas</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {areas.map(([t, n]) => (
              <Link key={t} href={`/properties?location=${encodeURIComponent(t)}`} className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-400 hover:shadow-sm">
                <MapPin className="h-4 w-4 text-teal-700" />
                <p className="mt-1 font-semibold text-slate-900">{t}</p>
                <p className="text-xs text-slate-500">{n} {n === 1 ? 'home' : 'homes'}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-[#124E50] p-7 text-white">
            <Building2 className="h-7 w-7 text-teal-200" />
            <h2 className="mt-3 text-2xl font-bold">Estate agent? Claim your agency</h2>
            <p className="mt-2 text-sm text-teal-100">Find your branch in the directory and claim it. If it isn&apos;t there, add it and start listing properties.</p>
            <Link href="/dashboard/signup" className="mt-5 inline-block rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#124E50] hover:bg-teal-50">Find my agency</Link>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-7">
            <Landmark className="h-7 w-7 text-teal-700" />
            <h2 className="mt-3 text-2xl font-bold text-slate-900">Mortgage broker?</h2>
            <p className="mt-2 text-sm text-slate-600">Join Homeverb to meet buyers who are ready to talk about finance.</p>
            <Link href="/broker/login" className="mt-5 inline-block rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50">Broker sign in</Link>
          </div>
        </div>
        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-400"><Heart className="h-3.5 w-3.5" /> Save homes with the heart and find them again under Saved.</p>
      </section>

      <PublicFooter />
    </div>
  );
}
