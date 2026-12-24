import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { HomeverbLogo } from '@/components/brand/logo';

const link = 'rounded-md px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white';

/** Slim header for the Homeverb 360 pages. Sign-in lives here, not in the main site header. */
export function ProNav() {
  return (
    <header className="sticky top-0 z-40 bg-[#0d3a3c] text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Link href="/360" className="mr-4 flex items-center gap-3" aria-label="Homeverb 360">
          <HomeverbLogo tone="light" height={26} />
          <span className="rounded-md border border-white/30 px-2 py-0.5 text-sm font-semibold tracking-wide">360</span>
        </Link>
        <nav className="hidden items-center sm:flex" aria-label="Homeverb 360">
          <Link href="/360/agents" className={link}>Estate agents</Link>
          <Link href="/360/brokers" className={link}>Mortgage brokers</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/" className={`${link} hidden md:block`}>Back to Homeverb</Link>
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
      <nav className="flex border-t border-white/10 sm:hidden" aria-label="Homeverb 360 sections">
        <Link href="/360/agents" className="flex-1 py-2.5 text-center text-sm font-medium text-white/85">Estate agents</Link>
        <Link href="/360/brokers" className="flex-1 border-l border-white/10 py-2.5 text-center text-sm font-medium text-white/85">Mortgage brokers</Link>
      </nav>
    </header>
  );
}
