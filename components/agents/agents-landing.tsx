import Link from 'next/link';
import { ArrowRight, Building2, Map as MapIcon, MapPin, Search, Store, UserCheck, Home } from 'lucide-react';
import { AgentHeroSearch } from '@/components/agents/agent-hero-search';

export function AgentsLanding({ total, cities }: { total: number; cities: [string, number][] }) {
  const chips: [string, string][] = [['Browse all agents', '/estate-agents?all=1'], ['On a map', '/estate-agents?view=map'], ['On Homeverb', '/estate-agents?claimed=1'], ['Most listings', '/estate-agents?listings=1&sort=listings']];
  const steps: [typeof Search, string, string][] = [
    [Search, 'Find your agency', 'Search the directory by name, town or postcode.'],
    [UserCheck, 'Claim it', 'Sign up and claim your branch. Matching your website’s email domain gets you approved straight away.'],
    [Home, 'List your properties', 'Add listings with photos and start receiving enquiries.'],
  ];
  return (
    <>
      <section className="bg-gradient-to-b from-teal-50 via-white to-slate-50 px-4 pb-10 pt-8 sm:pt-12">
        <div className="mx-auto max-w-6xl text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#124E50] sm:text-4xl md:text-5xl">Find an estate agent near you</h1>
          <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600 sm:text-lg">Search {total ? `${total.toLocaleString()} ` : ''}estate agents across the UK by name, town or postcode, on a list, grid or map.</p>

          {/* the logo banner, with the search bar sitting on it */}
          <div className="relative mt-8 pb-10 sm:pb-12">
            <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-900/10 ring-1 ring-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/estate-agent-logos.webp" alt="Reeds Rains, Connells, Your Move, Foxtons, Purple Bricks, Savills, Yopa, Chancellors, William H Brown, Hunters, Knight Frank and haart" width={776} height={318} className="block h-auto w-full px-4 pb-14 pt-6 sm:px-10 sm:pb-16 sm:pt-10" />
            </div>
            <div className="absolute inset-x-3 bottom-0 sm:inset-x-10">
              <AgentHeroSearch />
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {chips.map(([l, h]) => (
              <Link key={l} href={h} className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:border-teal-400 hover:text-teal-800">{l}</Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          <Link href="/estate-agents?view=map" className="group rounded-2xl bg-gradient-to-br from-teal-600 to-[#124E50] p-6 text-white shadow-sm transition hover:shadow-lg">
            <MapIcon className="h-7 w-7" />
            <h2 className="mt-3 text-xl font-bold">Browse agents on a map</h2>
            <p className="mt-1 text-sm text-teal-50">See every branch near you, draw an area, and tap a pin for phone and website.</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">Open the map <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
          </Link>
          <Link href="/estate-agents?all=1" className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
            <Store className="h-7 w-7 text-teal-700" />
            <h2 className="mt-3 text-xl font-bold text-slate-900">Search the directory</h2>
            <p className="mt-1 text-sm text-slate-600">Filter by agents on Homeverb or with listings, and sort by name, nearest or most listings.</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700">Browse all agents <ArrowRight className="h-4 w-4" /></span>
          </Link>
          <Link href="/properties" className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
            <Building2 className="h-7 w-7 text-teal-700" />
            <h2 className="mt-3 text-xl font-bold text-slate-900">Looking for a home?</h2>
            <p className="mt-1 text-sm text-slate-600">Search homes to buy and rent, with list, grid and map views.</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700">Search homes <ArrowRight className="h-4 w-4" /></span>
          </Link>
        </div>
      </section>

      {cities.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">Popular areas</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {cities.map(([c, n]) => (
              <Link key={c} href={`/estate-agents?city=${encodeURIComponent(c)}`} className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-400 hover:shadow-sm">
                <MapPin className="h-4 w-4 text-teal-700" />
                <p className="mt-1 font-semibold text-slate-900">{c}</p>
                <p className="text-xs text-slate-500">{n} {n === 1 ? 'agent' : 'agents'}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h2 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Estate agent? Get listed in three steps</h2>
        <p className="mb-4 text-sm text-slate-600">Your agency may already be in the directory, so there&apos;s nothing to build from scratch.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map(([Icon, t, d], i) => (
            <div key={t} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-teal-800">{i + 1}</span>
                <Icon className="h-5 w-5 text-teal-700" />
              </div>
              <h3 className="mt-3 text-lg font-bold text-slate-900">{t}</h3>
              <p className="mt-1 text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-2xl bg-[#124E50] p-7 text-center text-white">
          <h2 className="text-2xl font-bold">Find my agency</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-teal-100">Claim your branch, or add it if it isn&apos;t listed, then start listing properties on Homeverb.</p>
          <Link href="/dashboard/signup" className="mt-5 inline-block rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#124E50] hover:bg-teal-50">Claim or add your agency</Link>
        </div>
      </section>
    </>
  );
}
