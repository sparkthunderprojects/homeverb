import Link from 'next/link';
import { Search } from 'lucide-react';

export function PublicNav() {
  return (
    <header className="sticky top-0 z-40 bg-[#124E50] text-white shadow-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M3 12L12 4L21 12V20C21 20.5523 20.5523 21 20 21H15V14H9V21H4C3.44772 21 3 20.5523 3 20V12Z" fill="white" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Homeverb</span>
        </Link>

        {/* Search bar */}
        <form action="/properties" className="hidden flex-1 sm:block">
          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              name="location"
              placeholder="Location, postcode or keyword"
              className="w-full rounded-lg border border-white/20 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-white focus:ring-2 focus:ring-white/30"
            />
          </div>
        </form>

        {/* Nav links */}
        <nav className="flex items-center gap-1 text-sm sm:gap-2">
          <Link href="/properties" className="rounded-md px-2.5 py-2 font-medium text-white/90 transition hover:bg-white/10 hover:text-white sm:px-3">
            For Sale
          </Link>
          <Link href="/properties?listing_type=rent" className="rounded-md px-2.5 py-2 font-medium text-white/90 transition hover:bg-white/10 hover:text-white sm:px-3">
            To Rent
          </Link>
          <Link href="/properties?property_type=detached" className="hidden rounded-md px-3 py-2 font-medium text-white/90 transition hover:bg-white/10 hover:text-white md:inline-block">
            Houses
          </Link>
          <Link href="/properties?property_type=flat" className="hidden rounded-md px-3 py-2 font-medium text-white/90 transition hover:bg-white/10 hover:text-white md:inline-block">
            Flats
          </Link>
          <Link href="/saved" className="rounded-md px-2.5 py-2 font-medium text-white/90 transition hover:bg-white/10 hover:text-white sm:px-3">
            Saved
          </Link>
          <Link href="/mortgage-calculator" className="hidden rounded-md px-3 py-2 font-medium text-white/90 transition hover:bg-white/10 hover:text-white lg:inline-block">
            Mortgages
          </Link>
          <Link href="/dashboard/login" className="rounded-md px-2.5 py-2 font-medium text-white/90 transition hover:bg-white/10 hover:text-white sm:px-3">
            For Agents
          </Link>
          <Link href="/broker/login" className="rounded-md px-2.5 py-2 font-medium text-white/90 transition hover:bg-white/10 hover:text-white sm:px-3">
            For Brokers
          </Link>
        </nav>
      </div>

      {/* Mobile search */}
      <div className="border-t border-white/10 px-4 py-2 sm:hidden">
        <form action="/properties">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              name="location"
              placeholder="Location, postcode or keyword"
              className="w-full rounded-lg border border-white/20 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />
          </div>
        </form>
      </div>
    </header>
  );
}
