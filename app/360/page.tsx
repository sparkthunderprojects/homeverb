export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Download } from 'lucide-react';
import { ProNav } from '@/components/pro/pro-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';
import { SupportChat } from '@/components/support/support-chat';
import { HelpSearch } from '@/components/help/help-search';
import { HELP_ARTICLES } from '@/lib/help/articles';
import { HELP_CATEGORIES } from '@/lib/help/types';

export const metadata: Metadata = {
  title: 'Homeverb 360 for property professionals | Homeverb',
  description: 'Homeverb 360 is the professional side of Homeverb: listings, enquiries, viewings, offers and valuations for agents, leads for mortgage brokers, and a claimed page for conveyancers.',
  alternates: { canonical: `${SITE_URL}/360` },
};

const GOALS = [
  { title: 'I want more enquiries on my listings', text: 'List by feed or by hand. Phone and email go straight to you.', href: '/360/agents' },
  { title: 'I want more valuation requests', text: 'Sellers ask your agency for a valuation from your Homeverb page.', href: '/360/agents' },
  { title: 'I want clients who chose my firm', text: 'For brokers and conveyancers.', href: '/360/brokers' },
];

const PATHS = [
  { href: '/360/agents', title: 'Estate agents', text: 'Sales listings, enquiries, viewings, offers and valuations in one place.', points: ['BLM feed or listings by hand', 'Viewing diary, applicants, sales progression', 'Brochures and seller updates'], soon: false },
  { href: '/360/lettings', title: 'Letting agents', text: 'Lettings shown as lettings, with the questions tenants ask.', points: ['Tenant enquiries and viewings', 'Compliance dates and maintenance jobs', 'Landlord update links'], soon: false },
  { href: '/360/commercial', title: 'Commercial agents', text: 'Offices, retail and industrial priced per sq ft.', points: ['Commercial search by use and size', 'Its own agent search', 'Same workspace as residential'], soon: false },
  { href: '/360/brokers', title: 'Mortgage brokers', text: 'A profile checked against the FCA Register, and enquiries from buyers who choose you.', points: ['Leads, cases and appointments', 'Referrals from agents who pick you', 'Reply time on your profile'], soon: false },
  { href: '/360/conveyancers', title: 'Conveyancers', text: 'Your firm is probably already listed. Claim the page and keep it accurate.', points: ['Your services and areas', 'The contact details you choose', 'Seen beside homes near you'], soon: false },
  { href: '/360/tradespeople', title: 'Tradespeople', text: 'Be on the list letting agents contact for repairs, maintenance and building work.', points: ['Contractor profile subscription', 'Joined on Traderverb', 'Agents choose who to contact'] },
  { href: '/360/housebuilders', title: 'Housebuilders', text: 'New-homes developments and plots. Join the waiting list.', points: ['Developments and plots'], soon: true },
];

const GUIDES = [
  { title: 'Estate agency and lettings guide', text: 'The branch workspace and the tools.', file: '/downloads/Homeverb-Agency-Membership-Guide.pdf', cover: '/360/cover-agency.jpg', size: 'PDF, about 4 MB' },
  { title: 'Mortgage broker guide', text: 'Your profile, leads, cases and referrals.', file: '/downloads/Homeverb-Mortgage-Broker-Guide.pdf', cover: '/360/cover-broker.jpg', size: 'PDF, about 2 MB' },
  { title: 'Conveyancing firm guide', text: 'Claim your page and show what you do.', file: '/downloads/Homeverb-Conveyancing-Firm-Guide.pdf', cover: '/360/cover-conveyancer.jpg', size: 'PDF, about 2 MB' },
];

const SMALL = [
  { title: 'Brochures and posts', text: 'A printable brochure and ready-to-post social images for every listing.' },
  { title: 'Seller updates', text: 'A private link for each seller, with your notes, so there is no phone tag.' },
  { title: 'Sales progression', text: 'Milestones, chasers and ID and AML checklists until the deal completes.' },
  { title: 'BLM feed', text: 'Send your stock from your current software. No re-typing listings.' },
];

export default function Page() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <ProNav />
      <section className="bg-[#1e273b] text-white">
        <div className="lg:grid lg:min-h-[880px] lg:grid-cols-2">
          <div className="py-14 sm:py-20 lg:flex lg:flex-col lg:justify-center lg:py-12" style={{ paddingLeft: 'max(1rem, calc((100vw - 72rem) / 2 + 1.5rem))', paddingRight: '1.5rem' }}>
            <p className="text-sm font-medium text-teal-200">Homeverb 360, for property professionals</p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[56px]">Be found. Be fast. Keep every enquiry.</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-200">Homeverb 360 is where estate agents, letting agents, commercial agents, mortgage brokers and conveyancers reach people who are moving. Sign up online and get every enquiry, with no sales call.</p>
            <ul className="mt-7 max-w-xl space-y-2.5">
              {GOALS.map((g) => (
                <li key={g.title}>
                  <Link href={g.href} className="flex items-center justify-between gap-4 border border-white/20 bg-white/10 px-4 py-3.5 transition hover:bg-white/15" style={{ borderRadius: 4 }}>
                    <span><span className="block font-semibold">{g.title}</span><span className="block text-sm text-teal-100/80">{g.text}</span></span>
                    <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-teal-300">Start <ArrowRight className="h-4 w-4" aria-hidden /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="hidden items-center justify-center p-6 lg:flex">
            <img src="/360/banner-agents-full.webp" alt="" className="max-h-[560px] w-full object-contain" width={2378} height={1649} />
          </div>
          <div className="px-4 pb-10 lg:hidden">
            <img src="/360/banner-agents-full.webp" alt="" className="mx-auto max-h-64 w-full object-contain" width={2378} height={1649} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="choose">
        <h2 id="choose" className="text-3xl font-semibold tracking-tight">Choose your business</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">Each type of business has its own page, so you only read what applies to you.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PATHS.map((p) => (
            <Link key={p.href} href={p.href} className={`group flex flex-col border p-6 transition hover:border-[#124E50] ${p.soon ? 'border-dashed border-slate-300 bg-slate-50' : 'border-slate-200'}`} style={{ borderRadius: 6 }}>
              {p.soon && <span className="mb-2 w-fit bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800" style={{ borderRadius: 3 }}>Coming soon</span>}
              <h3 className="text-xl font-semibold tracking-tight">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{p.text}</p>
              <ul className="mt-4 flex-1 divide-y divide-slate-100 border-t border-slate-100 text-sm text-slate-700">
                {p.points.map((x) => <li key={x} className="py-2">{x}</li>)}
              </ul>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700">{p.soon ? 'Join the waiting list' : 'See how it works'} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-6 sm:px-6" aria-labelledby="workspace">
        <h2 id="workspace" className="text-3xl font-semibold tracking-tight">One workspace, from first enquiry to keys</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">The tools line up with the way a deal actually runs.</p>
        <div className="mt-8 max-w-3xl">
          <img src="/360/dashboard.jpg" alt="Example agent dashboard showing what needs doing today" className="w-full shadow-xl" style={{ borderRadius: 6 }} width={1150} height={820} />
          <p className="mt-2 text-xs text-slate-500">Example data shown for illustration.</p>
        </div>

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-2xl font-semibold tracking-tight">Viewings without the clashes</h3>
            <p className="mt-3 text-lg leading-relaxed text-slate-600">One diary for the whole branch. Double bookings are flagged before they happen, and viewings the buyer has not confirmed stand out.</p>
            <ul className="mt-5 divide-y divide-slate-200 border-t border-slate-200 text-slate-700">
              <li className="py-2.5">Key tracking and viewing feedback</li>
              <li className="py-2.5">Text the buyer when you are running late</li>
            </ul>
          </div>
          <figure>
            <img src="/360/diary.jpg" alt="Example branch viewing diary" className="w-full border border-slate-200 shadow-lg" style={{ borderRadius: 6 }} width={1180} height={660} loading="lazy" />
            <figcaption className="mt-2 text-xs text-slate-500">Example data shown for illustration.</figcaption>
          </figure>
        </div>

        <div className="mt-16 grid items-center gap-10 lg:grid-cols-2">
          <figure className="order-2 lg:order-1">
            <img src="/360/applicants.jpg" alt="Example applicant register matched to a new listing" className="w-full border border-slate-200 shadow-lg" style={{ borderRadius: 6 }} width={1150} height={820} loading="lazy" />
            <figcaption className="mt-2 text-xs text-slate-500">Example data shown for illustration.</figcaption>
          </figure>
          <div className="order-1 lg:order-2">
            <h3 className="text-2xl font-semibold tracking-tight">Match applicants to new stock</h3>
            <p className="mt-3 text-lg leading-relaxed text-slate-600">Keep a register of who is looking for what. When a new listing comes in, see which applicants it fits and email them in one go.</p>
            <ul className="mt-5 divide-y divide-slate-200 border-t border-slate-200 text-slate-700">
              <li className="py-2.5">One register for the whole branch</li>
              <li className="py-2.5">Matches on every listing</li>
            </ul>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SMALL.map((x) => (
            <div key={x.title} className="border-t-2 border-[#124E50] pt-3">
              <h3 className="font-semibold">{x.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{x.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 bg-[#f0f7f5]" aria-labelledby="costs">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 id="costs" className="text-3xl font-semibold tracking-tight">Clear about what it costs</h2>
          <p className="mt-3 max-w-2xl text-lg text-slate-600">Prices are in the guides, not behind a phone call. Nobody can pay to change how results are sorted.</p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <div className="bg-[#124E50] p-7 text-white" style={{ borderRadius: 6 }}>
              <p className="text-sm text-teal-100">Estate and letting agents</p>
              <p className="mt-1 text-4xl font-semibold tracking-tight">6 months free</p>
              <p className="mt-3 text-sm text-teal-50/90">From the day a branch joins. The price after that, and how it works, is in the agent guide below.</p>
            </div>
            <div className="border border-slate-200 bg-white p-7" style={{ borderRadius: 6 }}>
              <p className="text-sm text-slate-600">Mortgage brokers</p>
              <p className="mt-1 text-4xl font-semibold tracking-tight">Free today</p>
              <p className="mt-3 text-sm text-slate-600">At least 30 days&apos; notice before we charge for anything you already use.</p>
            </div>
            <div className="border border-slate-200 bg-white p-7" style={{ borderRadius: 6 }}>
              <p className="text-sm text-slate-600">Conveyancers</p>
              <p className="mt-1 text-4xl font-semibold tracking-tight">Free today</p>
              <p className="mt-3 text-sm text-slate-600">Claiming and editing your firm&apos;s page costs nothing at the moment.</p>
            </div>
          </div>
          <p className="mt-6 text-sm text-slate-600"><Link href="/terms/professionals" className="font-semibold text-teal-700 underline-offset-4 hover:underline">Terms for agents and professionals</Link></p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="guides">
        <h2 id="guides" className="text-3xl font-semibold tracking-tight">Download the guides</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">A short PDF for each business, with screens, how it works and how to get started.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {GUIDES.map((g) => (
            <div key={g.file} className="overflow-hidden border border-slate-200" style={{ borderRadius: 6 }}>
              <img src={g.cover} alt="" className="w-full" width={640} height={360} loading="lazy" />
              <div className="p-5">
                <h3 className="font-semibold">{g.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{g.text}</p>
                <a href={g.file} download className="mt-4 inline-flex items-center gap-2 bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d3a3c]" style={{ borderRadius: 4 }}><Download className="h-4 w-4" aria-hidden /> Download PDF</a>
                <p className="mt-2 text-xs text-slate-500">{g.size}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50" aria-labelledby="help">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 id="help" className="text-3xl font-semibold tracking-tight">Help centre</h2>
          <p className="mt-3 max-w-2xl text-lg text-slate-600">{HELP_ARTICLES.length} answers for agencies and brokers, from claiming your firm to the property feed. Search, or browse by topic.</p>
          <div className="mt-6 max-w-2xl"><HelpSearch articles={HELP_ARTICLES.map((a) => ({ slug: a.slug, title: a.title, summary: a.summary, keywords: a.keywords, category: a.category }))} /></div>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {HELP_CATEGORIES.map((c) => (
              <li key={c.key}><Link href={`/360/help#c-${c.key}`} className="block border border-slate-200 bg-white p-4 transition hover:border-[#124E50]" style={{ borderRadius: 4 }}><span className="block font-semibold">{c.label}</span><span className="mt-0.5 block text-sm text-slate-600">{c.blurb}</span></Link></li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-slate-600">Cannot find it? Use the <b>Help and support</b> button at the bottom right of this page.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6" aria-labelledby="start">
        <h2 id="start" className="text-3xl font-semibold tracking-tight">Start in about 10 minutes</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            ['Find or create your firm', 'Search the directory for your branch or firm, or add it if it is not listed.'],
            ['Claim it', 'Tell us your role. We check the claim before anything goes live.'],
            ['Add your homes or details', 'Connect your feed or add listings by hand, or complete your firm profile.'],
          ].map(([t, x]) => (
            <div key={t} className="border-t-2 border-[#124E50] pt-3">
              <h3 className="font-semibold">{t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{x}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-6 bg-[#124E50] px-8 py-10 text-white" style={{ borderRadius: 6 }}>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Create an account and you are in</h2>
            <p className="mt-1 text-teal-100">No sales call. No contact-us form.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard/signup" className="bg-white px-5 py-3 text-[15px] font-semibold text-[#0d3a3c] hover:bg-teal-50" style={{ borderRadius: 4 }}>Create an agent account</Link>
            <Link href="/broker/signup" className="border border-white/40 px-5 py-3 text-[15px] font-semibold hover:bg-white/10" style={{ borderRadius: 4 }}>Register a broker firm</Link>
            <Link href="/conveyancers/join" className="border border-white/40 px-5 py-3 text-[15px] font-semibold hover:bg-white/10" style={{ borderRadius: 4 }}>Find your firm</Link>
          </div>
        </div>
      </section>
      <PublicFooter />
      <SupportChat audience="agents" />
    </div>
  );
}
