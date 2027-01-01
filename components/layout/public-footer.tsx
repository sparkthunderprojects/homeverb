import Link from 'next/link';
import { ArrowUp } from 'lucide-react';
import { HomeverbLogo } from '@/components/brand/logo';
import { AppBadges } from '@/components/layout/app-badges';
import { NetworkStrip } from '@/components/layout/network-strip';

type Col = { title: string; links: [string, string][] };

const COLUMNS: Col[] = [
  {
    title: 'Buy',
    links: [
      ['Homes for sale', '/properties?listing_type=sale'],
      ['Home match quiz', '/match'],
      ['Saved homes', '/saved'],
      ['What can I afford?', '/affordability'],
      ['My shortlist', '/shortlist'],
      ['Viewing day planner', '/viewing-planner'],
      ['Compare homes', '/compare'],
      ['Buying checklist', '/buying-checklist'],
      ['Find a mortgage broker', '/mortgage-brokers'],
      ['Find a conveyancer', '/conveyancers'],
      ['Postcode search', '/postcode'],
      ['Relocating for work', '/relocating'],
      ['Mortgage calculator', '/mortgage-calculator'],
      ['Stamp duty calculator', '/stamp-duty-calculator'],
    ],
  },
  {
    title: 'Rent',
    links: [
      ['Homes to rent', '/properties?listing_type=rent'],
      ['Rent or buy?', '/rent-vs-buy'],
      ['Buy-to-let calculator', '/buy-to-let'],
      ['Find an estate agent', '/estate-agents'],
    ],
  },
  {
    title: 'House prices',
    links: [
      ["What's my home worth?", '/home-value'],
      ['Ask agents for a valuation', '/valuation'],
      ['Connect your listings (agents)', '/feed-guide'],
      ['House prices by area', '/house-prices'],
      ['Sold house prices', '/sold-prices'],
      ['Compare two areas', '/compare-areas'],
      ['UK average house price', '/house-prices/united-kingdom'],
      ['England', '/house-prices/england'],
      ['Scotland', '/house-prices/scotland'],
      ['Wales', '/house-prices/wales'],
    ],
  },
  {
    title: 'Popular locations',
    links: [
      ['London', '/properties?location=London'],
      ['Manchester', '/properties?location=Manchester'],
      ['Birmingham', '/properties?location=Birmingham'],
      ['Leeds', '/properties?location=Leeds'],
      ['Bristol', '/properties?location=Bristol'],
      ['Liverpool', '/properties?location=Liverpool'],
      ['Glasgow', '/properties?location=Glasgow'],
      ['Cardiff', '/properties?location=Cardiff'],
    ],
  },
  {
    title: 'Homeverb',
    links: [
      ['Property guides', '/guides'],
      ['Area guides', '/place'],
      ['About Homeverb', '/about'],
      ['Our sites', '/our-sites'],
      ['Press and logos', '/press'],
      ['How Homeverb works', '/how-homeverb-works'],
      ['Estate agent directory', '/estate-agents'],
    ],
  },
  {
    title: 'For professionals',
    links: [
      ['Homeverb 360', '/360'],
      ['For estate agents', '/360/agents'],
      ['For letting agents', '/360/lettings'],
      ['For commercial agents', '/360/commercial'],
      ['For housebuilders', '/360/housebuilders'],
      ['For mortgage brokers', '/360/brokers'],
      ['For tradespeople', '/360/tradespeople'],
      ['Broker plans', '/for-brokers'],
      ['Terms for agents and brokers', '/terms/professionals'],
      ['Schools: manage your page', '/for-schools'],
      ['Terms for schools', '/terms/schools'],
    ],
  },
];

export function PublicFooter() {
  const link = 'text-slate-300 transition hover:text-white hover:underline underline-offset-2';
  return (
    <footer className="mt-16 bg-[#0d3a3c] text-slate-300 print:hidden">
      <NetworkStrip />
      {/* top band: brand + app badges */}
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="max-w-md">
            <Link href="/" aria-label="Homeverb home"><HomeverbLogo tone="light" height={34} /></Link>
            <p className="mt-3 text-sm text-slate-300">Property search, estate agents, sold prices and area price trends in one place.</p>
          </div>
          <div>
            <p className="mb-2.5 text-sm font-semibold text-white">Get the Homeverb app</p>
            <AppBadges />
          </div>
        </div>
      </div>

      {/* link columns */}
      <nav aria-label="Footer" className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:grid-cols-6 lg:px-8">
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <p className="mb-3 text-sm font-semibold text-white">{c.title}</p>
            <ul className="space-y-2 text-sm">
              {c.links.map(([label, href]) => (
                <li key={label}><Link href={href} className={link}>{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* legal */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl space-y-3 px-4 py-6 text-xs leading-relaxed text-slate-400 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>© {new Date().getFullYear()} Homeverb. Part of the Sparkthunder family. All rights reserved. <Link href="/privacy" className="ml-2 underline-offset-2 hover:text-white hover:underline">Privacy</Link> · <Link href="/terms" className="underline-offset-2 hover:text-white hover:underline">Terms</Link> · <Link href="/cookies" className="underline-offset-2 hover:text-white hover:underline">Cookies</Link> · <Link href="/complaints" className="underline-offset-2 hover:text-white hover:underline">Complaints</Link> · <Link href="/data-sources" className="underline-offset-2 hover:text-white hover:underline">Data sources</Link> · <Link href="/accessibility" className="underline-offset-2 hover:text-white hover:underline">Accessibility</Link> · <Link href="/legal" className="underline-offset-2 hover:text-white hover:underline">All legal</Link></p>
            <a href="#top" className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 font-medium text-slate-200 transition hover:bg-white/10 hover:text-white">
              <ArrowUp className="h-3.5 w-3.5" aria-hidden /> Back to top
            </a>
          </div>
          <p>Sold house prices and the House Price Index contain HM Land Registry data © Crown copyright and database right, licensed under the Open Government Licence v3.0.</p>
          <p>Listings include sample data while Homeverb is in development. Mortgage and stamp duty calculators are for illustration only and are not financial advice.</p>
        </div>
      </div>
    </footer>
  );
}
