export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'How Homeverb works | Homeverb',
  description: 'How a search works, where our information comes from, what our tools can and cannot tell you, and what is never for sale on Homeverb.',
  alternates: { canonical: `${SITE_URL}/how-homeverb-works` },
};

const RULES = [
  { t: 'Results sorted your way', d: 'Results follow the sort you pick. Nobody can pay to change that.' },
  { t: 'Every number has a source', d: 'Each page names where its figures come from and what they leave out.' },
  { t: 'No pressure tactics', d: 'No fake \u201cpeople viewing now\u201d banners or countdown timers. If a number sits beside a home, we can measure it.' },
  { t: 'Your enquiry goes to one place', d: 'It goes to the agent you contacted and nobody else.' },
];

const SHOTS = [
  { src: '/about/search.jpg', url: 'homeverb.co.uk', t: 'Search the way you speak', d: 'Type what you want in your own words, like \u201c3 bed house with a garden near Leeds under \u00a3350k\u201d. Homeverb turns it into filters you can change.', li: ['Buy, rent and sold prices in one search box', 'Student and commercial search with their own filters'], cap: '' },
  { src: '/about/results.jpg', url: 'homeverb.co.uk/properties', t: 'Results with the context you need', d: 'See the monthly cost beside the price, compare homes, save a search, and open a quick view without losing your place. Switch to a map and draw the area you care about.', li: ['Quick view, compare and save on every result', 'Estate agents in the area beside the results'], cap: 'Example listings. Homes marked \u201csample data\u201d are not real properties.' },
  { src: '/about/area.jpg', url: 'homeverb.co.uk/area/LS6', t: 'Check an area before you visit', d: 'Postcode districts have a guide made from official data: sold prices, council tax, broadband, stations and schools. Each figure names its source.', li: ['Sold prices from HM Land Registry', 'Council tax by band and broadband speeds'], cap: '' },
];

const STEPS = [
  { t: 'You say what you want', d: 'Use the filters, or type a sentence. A sentence is turned into the same filters, which you can still change.' },
  { t: 'Homes come from agents', d: 'Estate agents add their own homes or send them from their property software. We do not write the listings.' },
  { t: 'You choose the order', d: 'Results follow the sort you pick, such as most recent or price. Nobody can pay to be higher.' },
  { t: 'We add official context', d: 'Sold prices, schools, stations and more are shown beside each home, with the source and any limits.' },
];

const SOURCES: [string, string][] = [
  ['Sold prices and House Price Index', 'HM Land Registry'],
  ['Postcodes and council areas', 'ONS Postcode Directory'],
  ['Street-level crime', 'data.police.uk'],
  ['Flood zones and warnings', 'Environment Agency'],
  ['Schools', 'DfE, Scottish and Welsh Governments'],
  ['Stations', 'Department for Transport (NaPTAN)'],
  ['GPs, dentists and hospitals', 'NHS'],
  ['Maps and places', 'OpenStreetMap contributors'],
];

const CAN = ['Show recent sales in the same area beside a home', 'Show how long a home has been listed', 'Show what is nearby: stations, schools, shops and health services', 'Turn a sentence you type into search filters you can change'];
const CANNOT = ['See a home\u2019s condition, size or improvements', 'Replace a valuation or a survey', 'Predict what prices will do', 'Tell you which school catchment a home is in'];

const FAQ = [
  { q: 'Why are some estate agents listed with no homes?', a: 'Our directory lists branches from public records so you can find local agents. Only branches marked \u201cOn Homeverb\u201d have joined and added their own homes.' },
  { q: 'How does AI search work?', a: 'It reads the sentence you type and turns it into the same filters you can set by hand. You can change them afterwards, and it does not make up homes.' },
  { q: 'Does paying change where a home appears?', a: 'No. Nobody can pay to change how your results are sorted. Agents can feature a home. Featured homes are always marked and shown in their own strip, apart from your results, and they never change the order of the list.' },
  { q: 'Why do some homes say \u201csample data\u201d?', a: 'While Homeverb is growing, some listings are examples so you can see how the site works. They are marked and are not real properties. We remove them as real agents join.' },
];

export default function HowItWorks() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <PublicNav />

      <section className="bg-[#124E50] text-white">
        <div className="mx-auto grid max-w-6xl items-stretch gap-0 px-4 sm:px-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="py-14 sm:py-20 lg:pr-12">
            <h1 className="max-w-xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[56px]">Property search you can check for yourself</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-teal-50/90">Homeverb shows where its numbers come from, never lets payment change how your results are sorted, and says plainly what it cannot tell you.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/properties" className="rounded-lg bg-[#00d4c4] px-6 py-3.5 text-[15px] font-bold text-[#06292b] hover:bg-[#2be3d5]">Start searching</Link>
              <Link href="/data-sources" className="rounded-lg border border-teal-200/40 px-6 py-3.5 text-[15px] font-semibold text-white hover:bg-white/10">See our data sources</Link>
            </div>
          </div>
          <div className="hidden bg-cover bg-no-repeat lg:block" style={{ backgroundImage: 'url(/home-hero.webp)', backgroundPosition: '22% center' }} role="img" aria-label="Illustration of a street of homes" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="rely">
        <h2 id="rely" className="text-3xl font-semibold tracking-tight">What you can rely on</h2>
        <p className="mt-3 max-w-xl text-lg text-slate-600">Four rules we hold ourselves to on every page.</p>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {RULES.map((r) => (<div key={r.t} className="border-t-[3px] border-[#124E50] pt-4"><h3 className="text-xl font-semibold leading-snug">{r.t}</h3><p className="mt-2 text-[15px] leading-relaxed text-slate-600">{r.d}</p></div>))}
        </div>
      </section>

      <section className="bg-slate-50" aria-labelledby="see">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 id="see" className="text-3xl font-semibold tracking-tight">See what you can do</h2>
          <p className="mt-3 max-w-xl text-lg text-slate-600">These are screens from the live site, not illustrations.</p>
          <div className="mt-12 space-y-16">
            {SHOTS.map((s, i) => (
              <div key={s.t} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
                <div className={i % 2 ? 'lg:order-2' : ''}>
                  <h3 className="text-2xl font-semibold leading-tight tracking-tight">{s.t}</h3>
                  <p className="mt-3 text-base leading-relaxed text-slate-600">{s.d}</p>
                  <ul className="mt-4 divide-y divide-slate-200 border-t border-slate-200 text-[15px] text-slate-700">{s.li.map((x) => <li key={x} className="py-2.5">{x}</li>)}</ul>
                </div>
                <figure className={i % 2 ? 'lg:order-1' : ''}>
                  <div className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-[0_22px_60px_rgba(15,43,45,0.2)]">
                    <div className="flex h-8 items-center gap-1.5 bg-slate-200/80 px-3"><i className="h-2 w-2 rounded-full bg-slate-400/70" /><i className="h-2 w-2 rounded-full bg-slate-400/70" /><i className="h-2 w-2 rounded-full bg-slate-400/70" /><span className="ml-3 rounded bg-white px-3 py-0.5 text-[11px] text-slate-500">{s.url}</span></div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.src} alt={s.t} width={1568} height={772} loading="lazy" className="block w-full" />
                  </div>
                  {s.cap && <figcaption className="mt-2.5 text-xs text-slate-500">{s.cap}</figcaption>}
                </figure>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="how">
        <h2 id="how" className="text-3xl font-semibold tracking-tight">How a search works</h2>
        <p className="mt-3 max-w-xl text-lg text-slate-600">From the words you type to the list you see.</p>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.t}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#124E50] text-[15px] font-bold text-white">{i + 1}</span>
              <h3 className="mt-4 text-lg font-semibold">{s.t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-[#f0f7f5]" aria-labelledby="sell">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 id="sell" className="text-3xl font-semibold tracking-tight">How Homeverb is paid for, and what is never for sale</h2>
          <p className="mt-3 max-w-2xl text-lg text-slate-600">Searching is free. Nobody can buy a better place in your results. Agents can feature a home, but it is always marked and shown apart from the list.</p>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-[#124E50] p-8 text-white">
              <h3 className="text-2xl font-semibold">What you pay and what professionals pay</h3>
              <ul className="mt-5 divide-y divide-white/15 text-[15px] leading-relaxed text-teal-50">
                <li className="py-3">Searching for a home is free.</li>
                <li className="py-3">Estate agents and mortgage brokers join free today, with at least 30 days&rsquo; notice before we charge for anything they already use.</li>
                <li className="py-3">Agents can buy text message credits when they want them.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-8">
              <h3 className="text-2xl font-semibold">What is never for sale</h3>
              <ul className="mt-5 divide-y divide-slate-100 text-[15px] leading-relaxed text-slate-700">
                <li className="py-3">A higher place in your sorted results</li>
                <li className="py-3">A recommendation of any agent, broker or conveyancer</li>
                <li className="py-3">A change to a figure we show from official data</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="src">
        <h2 id="src" className="text-3xl font-semibold tracking-tight">Where our information comes from</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">We use official and open data wherever it exists, credit it, and say how old it is.</p>
        <dl className="mt-10 grid gap-x-14 md:grid-cols-2">
          {SOURCES.map(([a, b]) => (<div key={a} className="flex items-baseline justify-between gap-6 border-t border-slate-200 py-4 text-[15px]"><dt className="font-semibold">{a}</dt><dd className="text-right text-slate-500">{b}</dd></div>))}
        </dl>
        <Link href="/data-sources" className="mt-6 inline-block text-[15px] font-semibold text-teal-700 underline-offset-4 hover:underline">See every source and its limits</Link>
      </section>

      <section className="bg-slate-50" aria-labelledby="tools">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 id="tools" className="text-3xl font-semibold tracking-tight">What our tools can and cannot tell you</h2>
          <p className="mt-3 max-w-xl text-lg text-slate-600">A tool is only useful if you know how far to trust it.</p>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {[['They can', CAN], ['They cannot', CANNOT]].map(([h, items]) => (
              <div key={h as string} className="rounded-2xl border border-slate-200 bg-white p-8">
                <h3 className="text-xl font-semibold">{h as string}</h3>
                <ul className="mt-4 divide-y divide-slate-100 text-[15px] leading-relaxed text-slate-700">{(items as string[]).map((x) => <li key={x} className="py-3">{x}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="all">
        <h2 id="all" className="text-3xl font-semibold tracking-tight">Everyone in the move, in one place</h2>
        <p className="mt-3 max-w-xl text-lg text-slate-600">Homeverb is for people searching, and for the professionals who help them.</p>
        <div className="mt-10 grid gap-7 md:grid-cols-3">
          {[
            { img: '/home-hero.webp', pos: '30% 40%', t: 'Buyers and renters', d: 'Search homes, see sold prices, compare a shortlist, and contact agents directly.' },
            { img: '/student-hero.webp', pos: 'center 30%', t: 'Students', d: 'Rooms, houses and purpose-built accommodation near over 140 UK universities.' },
            { img: '/commercial-hero.webp', pos: 'center', t: 'Commercial', d: 'Offices, shops and industrial space, searched by use and size.' },
          ].map((c) => (
            <div key={c.t}>
              <div className="h-44 rounded-xl bg-cover" style={{ backgroundImage: `url(${c.img})`, backgroundPosition: c.pos }} role="img" aria-label={c.t} />
              <h3 className="mt-4 text-xl font-semibold">{c.t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{c.d}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-7 md:grid-cols-2">
          <div className="border-t border-slate-200 pt-5"><h3 className="text-lg font-semibold">Estate agents</h3><p className="mt-2 text-[15px] leading-relaxed text-slate-600">Over 1,000 branches are in our directory. A branch shows &ldquo;On Homeverb&rdquo; only after it has claimed its page and been approved.</p></div>
          <div className="border-t border-slate-200 pt-5"><h3 className="text-lg font-semibold">Mortgage brokers and conveyancers</h3><p className="mt-2 text-[15px] leading-relaxed text-slate-600">Conveyancing firms come from the regulator&rsquo;s register. We do not rank or recommend any firm.</p></div>
        </div>
      </section>

      <section className="bg-slate-50" aria-labelledby="faq">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 id="faq" className="text-3xl font-semibold tracking-tight">Questions people ask</h2>
          <div className="mt-8 divide-y divide-slate-200 border-t border-slate-200">
            {FAQ.map((f) => (<div key={f.q} className="py-5"><h3 className="text-lg font-semibold">{f.q}</h3><p className="mt-2 text-[15px] leading-relaxed text-slate-600">{f.a}</p></div>))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-[#124E50] px-8 py-10 text-white">
          <div><h2 className="max-w-lg text-3xl font-semibold tracking-tight">Find your next home with facts in front of you</h2><p className="mt-2 text-teal-100/90">Or read more about <Link href="/about" className="underline underline-offset-4">Homeverb</Link> and our <Link href="/help" className="underline underline-offset-4">help centre</Link>.</p></div>
          <Link href="/properties" className="rounded-lg bg-[#00d4c4] px-6 py-3.5 text-[15px] font-bold text-[#06292b] hover:bg-[#2be3d5]">Start searching</Link>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
