export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, Bus, Compass, GraduationCap, Home, Landmark, MapPin, PoundSterling, Search, ShieldCheck } from 'lucide-react';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { createPublicClient } from '@/lib/supabase/public';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Area guides: towns and cities, researched from official sources | Homeverb',
  description: 'Plain guides to towns and cities: history, getting around, schools, things to see and living there, with the latest house prices and council tax. Starting in Greater Manchester and Lancashire.',
  alternates: { canonical: `${SITE_URL}/place` },
};

type Row = { slug: string; name: string; county: string; place_type: string; summary: string | null };

/** The cities we are writing first. A card links through once its guide has been approved. */
const CITIES: { slug: string; name: string; county: string; line: string }[] = [
  { slug: 'manchester', name: 'Manchester', county: 'Greater Manchester', line: 'The region’s big city: its history, trams and trains, universities and neighbourhoods.' },
  { slug: 'salford', name: 'Salford', county: 'Greater Manchester', line: 'On the River Irwell, home to MediaCityUK and the Lowry.' },
  { slug: 'preston', name: 'Preston', county: 'Lancashire', line: 'Lancashire’s city on the River Ribble.' },
  { slug: 'lancaster', name: 'Lancaster', county: 'Lancashire', line: 'The historic county city, with a castle, a university and the coast close by.' },
];

const INSIDE: { Icon: typeof Home; title: string; text: string }[] = [
  { Icon: BookOpen, title: 'History', text: 'How the place came to be what it is, in a few clear paragraphs.' },
  { Icon: Bus, title: 'Getting around', text: 'Trains, trams, buses and the main roads, and where they take you.' },
  { Icon: GraduationCap, title: 'Schools and education', text: 'The schools and colleges on offer locally, and what is nearby.' },
  { Icon: Landmark, title: 'Things to see', text: 'Landmarks, parks and places worth a visit, with a note on each.' },
  { Icon: Home, title: 'Living here', text: 'The main neighbourhoods and what they are like to live in.' },
  { Icon: PoundSterling, title: 'House prices and council tax', text: 'The latest average price for the council area, how it has changed, and council tax by band.' },
  { Icon: MapPin, title: 'Map and nearby places', text: 'Where it sits, and the neighbouring places you may also be considering.' },
  { Icon: Search, title: 'Homes and people', text: 'One click to homes for sale and to rent there, and to local estate agents and conveyancers.' },
];

export default async function PlaceIndex() {
  const { data } = await createPublicClient().from('place_profiles').select('slug, name, county, place_type, summary').eq('status', 'approved').order('county').order('name').limit(2000);
  const rows = (data as Row[]) || [];
  const live = new Set(rows.map((r) => r.slug));
  const counties = Array.from(new Set(rows.map((r) => r.county)));
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />

      <section className="relative overflow-hidden bg-[#0d3a3c] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/places-banner.webp" alt="" width={1920} height={1080} className="absolute inset-0 h-full w-full object-cover" aria-hidden="true" />
        <div className="absolute inset-0 bg-black/10" aria-hidden="true" />
        <div className="relative mx-auto max-w-[1100px] px-4 py-10 sm:px-6 sm:py-20">
         <div className="max-w-[620px] rounded-xl bg-[#0d3a3c]/90 p-6 shadow-xl backdrop-blur-[2px] sm:p-9">
          <p className="text-sm font-semibold uppercase tracking-wider text-teal-200">Area guides</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">Know a place before you move there.</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-200">Plain guides to towns and cities: where they came from, how to get around, the schools, what to see and what it is like to live there. Each one sits next to the latest house prices and council tax for the area, and a way to see the homes for sale.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#cities" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[#0d3a3c] transition hover:bg-teal-50">Top cities <ArrowRight className="h-4 w-4" aria-hidden /></a>
            <a href="#all" className="rounded-lg border border-white/35 px-5 py-3 text-[15px] font-semibold text-white transition hover:bg-white/10">All guides</a>
          </div>
         </div>
        </div>
      </section>

      <main>
        <section id="cities" className="mx-auto max-w-[1100px] scroll-mt-20 px-4 py-12 sm:px-6">
          <h2 className="text-2xl font-bold text-slate-900">Top cities</h2>
          <p className="mt-1 max-w-2xl text-slate-600">We are starting in Greater Manchester and Lancashire. A city’s card becomes a link the day its guide goes live.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CITIES.map((c) => {
              const on = live.has(c.slug);
              const inner = (
                <>
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{c.county}</span>
                  <span className="mt-1 block text-xl font-bold text-slate-900">{c.name}</span>
                  <span className="mt-2 block text-sm leading-relaxed text-slate-600">{c.line}</span>
                  <span className={`mt-4 inline-flex items-center gap-1.5 text-sm font-semibold ${on ? 'text-teal-800' : 'text-slate-500'}`}>{on ? <>Read the guide <ArrowRight className="h-4 w-4" aria-hidden /></> : 'Coming soon'}</span>
                </>
              );
              return (
                <li key={c.slug}>
                  {on ? <Link href={`/place/${c.slug}`} className="flex h-full flex-col rounded-[3px] border border-slate-200 bg-white p-5 transition hover:border-teal-700">{inner}</Link> : <div className="flex h-full flex-col rounded-[3px] border border-dashed border-slate-300 bg-white/60 p-5">{inner}</div>}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-6">
            <h2 className="text-2xl font-bold text-slate-900">What is in every guide</h2>
            <p className="mt-1 max-w-2xl text-slate-600">Every guide follows the same layout, so you can compare one place with another.</p>
            <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
              {INSIDE.map(({ Icon, title, text }) => (
                <li key={title}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-800"><Icon className="h-5 w-5" aria-hidden /></span>
                  <h3 className="mt-3 font-semibold text-slate-900">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-[1100px] px-4 py-12 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900"><ShieldCheck className="h-6 w-6 text-teal-800" aria-hidden /> How the guides are made</h2>
              <p className="mt-3 leading-relaxed text-slate-700">Each guide is written from official and public sources, such as the local council, the Office for National Statistics, Historic England and the local transport authority. The sources are listed at the bottom of every guide, so you can check any claim yourself.</p>
              <p className="mt-3 leading-relaxed text-slate-700">A guide is read and approved before it goes live. House prices come from the HM Land Registry UK House Price Index and are for the whole council area, not the town alone, and we say so on the page.</p>
            </div>
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900"><Compass className="h-6 w-6 text-teal-800" aria-hidden /> A new place most nights</h2>
              <p className="mt-3 leading-relaxed text-slate-700">We add the guides one at a time, and a new place is written most nights. This page lists every guide that is live, and it grows as we go.</p>
              <p className="mt-3 leading-relaxed text-slate-700">Looking for a place that is not here yet? You can still search homes for sale or to rent there, and see sold prices and the area’s price history.</p>
              <Link href="/properties" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:underline">Search homes <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
          </div>
        </section>

        <section id="all" className="mx-auto max-w-[1100px] scroll-mt-20 px-4 pb-14 sm:px-6">
          <h2 className="text-2xl font-bold text-slate-900">All guides</h2>
          {rows.length === 0 ? <p className="mt-3 text-slate-600">The first guides are on their way.</p> : (
            <p className="mt-1 text-slate-600">{rows.length} {rows.length === 1 ? 'guide' : 'guides'} live so far.</p>
          )}
          {counties.map((c) => (
            <div key={c} className="mt-6">
              <h3 className="mb-2 text-lg font-bold text-slate-900">{c}</h3>
              <ul className="grid gap-3 sm:grid-cols-2">
                {rows.filter((r) => r.county === c).map((r) => (
                  <li key={r.slug} className="rounded-[3px] border border-slate-200 bg-white p-4">
                    <Link href={`/place/${r.slug}`} className="font-semibold text-teal-800 hover:underline">{r.name}</Link>
                    {r.summary && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{r.summary}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
