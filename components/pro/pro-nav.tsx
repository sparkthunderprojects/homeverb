import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { HomeverbLogo } from '@/components/brand/logo';

const link = 'whitespace-nowrap rounded-md px-2.5 py-2 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white';

/** Slim header for the Homeverb 360 pages. Sign-in lives here, not in the main site header. */
export function ProNav() {
  return (
    <header className="sticky top-0 z-40 bg-[#0d3a3c] text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6 2xl:grid 2xl:grid-cols-[1fr_auto_1fr]">
        <Link href="/360" className="mr-3 flex shrink-0 items-center gap-3" aria-label="Homeverb 360">
          <HomeverbLogo tone="light" height={26} />
          <span className="shrink-0 rounded-md border border-white/30 px-2 py-0.5 text-sm font-semibold tracking-wide">360</span>
        </Link>
        <nav className="hidden min-w-0 items-center 2xl:flex" aria-label="Homeverb 360">
          <Link href="/360/agents" className={link}>Estate agents</Link>
          <Link href="/360/lettings" className={link}>Letting agents</Link>
          <Link href="/360/commercial" className={link}>Commercial</Link>
          <Link href="/360/housebuilders" className={link}>Housebuilders</Link>
          <Link href="/360/brokers" className={link}>Mortgage brokers</Link>
          <Link href="/360/conveyancers" className={link}>Conveyancers</Link>
          <Link href="/360/tradespeople" className={link}>Tradespeople</Link>
          <Link href="/360/help" className={link}>Help centre</Link>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2 2xl:justify-self-end">
          <details className="group relative">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-sm font-semibold text-[#0d3a3c] transition hover:bg-teal-50 [&::-webkit-details-marker]:hidden">
              Sign in <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden />
            </summary>
            <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-sm text-slate-800 shadow-xl">
              <Link href="/dashboard/login" className="block px-4 py-3 hover:bg-slate-50"><span className="block font-semibold">Estate agents</span><span className="text-xs text-slate-500">Listings, enquiries, viewings</span></Link>
              <Link href="/broker/login" className="block border-t border-slate-100 px-4 py-3 hover:bg-slate-50"><span className="block font-semibold">Mortgage brokers</span><span className="text-xs text-slate-500">Firm profile and leads</span></Link>
            </div>
          </details>
        </div>
      </div>
      <nav className="flex overflow-x-auto border-t border-white/10 2xl:hidden [&>*:first-child]:ml-auto [&>*:last-child]:mr-auto" aria-label="Homeverb 360 sections">
        {[['/360/agents', 'Estate agents'], ['/360/lettings', 'Letting agents'], ['/360/commercial', 'Commercial'], ['/360/housebuilders', 'Housebuilders'], ['/360/brokers', 'Mortgage brokers'], ['/360/conveyancers', 'Conveyancers'], ['/360/tradespeople', 'Tradespeople'], ['/360/help', 'Help centre']].map(([h, l]) => (
          <Link key={h} href={h} className="shrink-0 whitespace-nowrap px-4 py-2.5 text-center text-sm font-medium text-white/85">{l}</Link>
        ))}
      </nav>
    </header>
  );
}
