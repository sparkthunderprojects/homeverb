export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Building2, Home, Key, Landmark, Store } from 'lucide-react';
import { ProNav } from '@/components/pro/pro-nav';
import { ProPrinciples } from '@/components/pro/pro-principles';
import { WorkspacePreview } from '@/components/pro/workspace-preview';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Homeverb 360 for property professionals | Homeverb',
  description: 'Homeverb 360 is the professional side of Homeverb: listings, enquiries, viewings, offers, valuations and reviews for agents, and leads for mortgage brokers. Free to join.',
  alternates: { canonical: `${SITE_URL}/360` },
};

const GOALS = [
  { title: 'I want more enquiries on my listings', text: 'List by feed or by hand. Phone and email go straight to you.', href: '/360/agents' },
  { title: 'I want more valuation requests', text: 'Sellers ask your agency for a valuation from your Homeverb page.', href: '/360/agents' },
  { title: 'I want clients who chose my firm', text: 'For mortgage brokers: enquiries from buyers who picked you.', href: '/360/brokers' },
];

const PATHS = [
  { href: '/360/agents', icon: Home, title: 'Estate agents', text: 'Sales listings, enquiries, viewings, offers and valuations in one place.', soon: false },
  { href: '/360/lettings', icon: Key, title: 'Letting agents', text: 'Lettings shown as lettings, with the questions tenants ask.', soon: false },
  { href: '/360/commercial', icon: Store, title: 'Commercial agents', text: 'Offices, retail and industrial priced per sq ft, with a commercial agent search.', soon: false },
  { href: '/360/housebuilders', icon: Building2, title: 'Housebuilders', text: 'New-homes developments and plots. Join the waiting list.', soon: true },
  { href: '/360/brokers', icon: Landmark, title: 'Mortgage brokers', text: 'A profile checked against the FCA Register, and enquiries from buyers who chose you.', soon: false },
];

export default function Page() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <ProNav />
      <section className="bg-[#0d3a3c] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="text-sm font-medium text-teal-200">For property professionals</p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[56px]">Be found. Be fast. Keep every enquiry.</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-200">Homeverb 360 is where estate agents, letting agents, commercial agents, housebuilders and mortgage brokers reach people who are moving. Sign up online, list free, and get every enquiry straight to you.</p>
            <ul className="mt-7 max-w-xl space-y-2.5">
              {GOALS.map((g) => (
                <li key={g.title}>
                  <Link href={g.href} className="flex items-center justify-between gap-4 rounded-xl border border-white/20 bg-white/10 px-4 py-3.5 transition hover:bg-white/15">
                    <span><span className="block font-semibold">{g.title}</span><span className="block text-sm text-teal-100/80">{g.text}</span></span>
                    <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-teal-300">Start <ArrowRight className="h-4 w-4" aria-hidden /></span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-slate-300">No sales call. No contact-us form. Create an account and you are in.</p>
          </div>
          <div className="hidden lg:block"><WorkspacePreview /></div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="choose">
        <h2 id="choose" className="text-3xl font-semibold tracking-tight">Choose your business</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">Each type of business has its own page, so you only read what applies to you.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {PATHS.map((p) => {
            const Icon = p.icon;
            return (
              <Link key={p.href} href={p.href} className={`group flex flex-col rounded-2xl border p-6 transition hover:border-[#124E50] hover:shadow-lg ${p.soon ? 'border-dashed border-slate-300 bg-slate-50' : 'border-slate-200'}`}>
                {p.soon && <span className="mb-3 w-fit rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">Coming soon</span>}
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0d3a3c]"><Icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="mt-4 text-xl font-semibold tracking-tight">{p.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{p.text}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700">{p.soon ? 'Join the waiting list' : 'See how it works'} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden /></span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="bg-[#f0f7f5]" aria-labelledby="free">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 md:grid-cols-2">
          <div>
            <h2 id="free" className="text-3xl font-semibold tracking-tight">Free to join, and clear about what comes next</h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-600">Prices are on the page, not behind a phone call. If anything you already use ever becomes paid, you will get at least 30 days&apos; notice first.</p>
            <p className="mt-3 text-lg leading-relaxed text-slate-600">Nobody pays to appear above a competitor. There is no paid ranking.</p>
            <p className="mt-6 text-sm text-slate-600"><Link href="/terms/professionals" className="font-semibold text-teal-700 underline-offset-4 hover:underline">Terms for agents and professionals</Link></p>
          </div>
          <div className="rounded-2xl border border-teal-100 bg-white p-8">
            <p className="text-sm text-slate-500">Homeverb 360, today</p>
            <p className="text-5xl font-semibold tracking-tight">Free</p>
            <ul className="mt-5 divide-y divide-slate-100 text-slate-700">
              {['Listings, by feed or by hand', 'Enquiries, viewings, offers and valuations', 'Public agency or firm page', 'Team members', '30 days\u2019 notice before charging for anything you use'].map((x) => <li key={x} className="py-2.5">✓ {x}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <ProPrinciples />

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-[#0d3a3c] px-8 py-10 text-white">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Ready to list your first property?</h2>
            <p className="mt-1 text-slate-300">Create an account and go live once your business is approved.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard/signup" className="rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[#0d3a3c] hover:bg-teal-50">Create an agent account</Link>
            <Link href="/broker/signup" className="rounded-lg border border-white/35 px-5 py-3 text-[15px] font-semibold hover:bg-white/10">Register a broker firm</Link>
          </div>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
