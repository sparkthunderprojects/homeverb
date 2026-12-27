export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'About Homeverb | Homeverb',
  description: 'Homeverb gives people searching for a home the facts they need to decide, and gives estate agents the tools to market their properties.',
  alternates: { canonical: `${SITE_URL}/about` },
};

const STAND = [
  { t: 'Informed', d: 'We show as much useful information as we can, with its source and what it leaves out.' },
  { t: 'Fair', d: 'Nobody can pay to change how your results are sorted, and we recommend no agent, broker or conveyancer.' },
  { t: 'Complete', d: 'One place to search, and one workspace for the people selling. Nothing is passed on without your say-so.' },
];

const PROS = [
  { t: 'Estate agents', d: 'List homes, manage enquiries, viewings and applicants, and market properties.', href: '/360/agents', cta: 'See agent tools' },
  { t: 'Mortgage brokers', d: 'A checked profile and a workspace for enquiries and cases.', href: '/360/brokers', cta: 'See broker tools' },
  { t: 'Conveyancers', d: 'Listed from the regulator\u2019s register. Claim your page and keep it up to date.', href: '/conveyancers', cta: 'Find your firm' },
  { t: 'Universities', d: 'Show your halls and approved student homes to students looking nearby.', href: '/student', cta: 'See student search' },
];

export default function About() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <PublicNav />

      <section className="bg-[#124E50] text-white">
        <div className="mx-auto grid max-w-6xl items-stretch px-4 sm:px-6 lg:grid-cols-[1.25fr_1fr]">
          <div className="py-14 sm:py-20 lg:pr-12">
            <h1 className="max-w-2xl text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl">Everything you need to know about a home, and everything an agent needs to sell it.</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-teal-50/90">Homeverb is a UK property site built around one idea: better information leads to better decisions, for the people searching and the people selling.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/properties" className="rounded-lg bg-[#00d4c4] px-6 py-3.5 text-[15px] font-bold text-[#06292b] hover:bg-[#2be3d5]">Start searching</Link>
              <Link href="/360" className="rounded-lg border border-teal-200/40 px-6 py-3.5 text-[15px] font-semibold text-white hover:bg-white/10">For property professionals</Link>
            </div>
          </div>
          <div className="hidden bg-cover bg-no-repeat lg:block" style={{ backgroundImage: 'url(/home-hero.webp)', backgroundPosition: '22% center' }} role="img" aria-label="Illustration of a street of homes" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="why">
        <h2 id="why" className="text-3xl font-semibold tracking-tight">Why Homeverb exists</h2>
        <p className="mt-3 max-w-xl text-lg text-slate-600">Searching for a home shouldn&apos;t mean opening ten tabs.</p>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-8">
            <h3 className="text-2xl font-semibold">For people searching</h3>
            <p className="mt-3 text-base leading-relaxed text-slate-600">Homeverb puts the facts beside every home: what nearby homes sold for, schools, transport, broadband, council tax and more. Each one names its source, so you can decide with the full picture in front of you.</p>
          </div>
          <div className="rounded-2xl bg-[#124E50] p-8 text-white">
            <h3 className="text-2xl font-semibold">For estate agents</h3>
            <p className="mt-3 text-base leading-relaxed text-teal-50/90">Agents get the tools to market their properties and manage the sale in one place, from the listing and brochure to viewings, applicants and updates for the seller.</p>
          </div>
        </div>
        <p className="mt-8 max-w-2xl text-lg text-slate-600">Buyers are better informed and agents are better equipped, and both work from the same information.</p>
      </section>

      <section className="bg-slate-50" aria-labelledby="stand">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 id="stand" className="text-3xl font-semibold tracking-tight">What we stand for</h2>
          <p className="mt-3 max-w-xl text-lg text-slate-600">Three commitments behind every page we build.</p>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {STAND.map((s) => (<div key={s.t} className="border-t-[3px] border-[#124E50] pt-4"><h3 className="text-xl font-semibold">{s.t}</h3><p className="mt-2 text-[15px] leading-relaxed text-slate-600">{s.d}</p></div>))}
          </div>
          <p className="mt-10 text-[15px]"><Link href="/how-homeverb-works" className="font-semibold text-teal-700 underline-offset-4 hover:underline">See how a search works and where our information comes from</Link></p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="pros">
        <h2 id="pros" className="text-3xl font-semibold tracking-tight">For professionals</h2>
        <p className="mt-3 max-w-xl text-lg text-slate-600">Homeverb is built with the people who help you move.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PROS.map((p) => (
            <Link key={p.t} href={p.href} className="group flex flex-col rounded-xl border border-slate-200 p-6 transition hover:border-[#124E50] hover:shadow-md">
              <h3 className="text-lg font-semibold">{p.t}</h3>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed text-slate-600">{p.d}</p>
              <span className="mt-4 text-sm font-semibold text-teal-700 group-hover:underline">{p.cta}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-slate-50" aria-labelledby="who">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
          <h2 id="who" className="text-2xl font-semibold tracking-tight">Who is behind Homeverb</h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">Homeverb is part of the Sparkthunder family of websites.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-[#124E50] px-8 py-10 text-white">
          <div><h2 className="max-w-lg text-3xl font-semibold tracking-tight">Find a home with the facts in front of you</h2><p className="mt-2 text-teal-100/90">Or read <Link href="/how-homeverb-works" className="underline underline-offset-4">how our search and data work</Link>.</p></div>
          <Link href="/properties" className="rounded-lg bg-[#00d4c4] px-6 py-3.5 text-[15px] font-bold text-[#06292b] hover:bg-[#2be3d5]">Start searching</Link>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
