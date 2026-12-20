import Link from 'next/link';
import { Search } from 'lucide-react';
import { NavDrawerButtons } from '@/components/layout/nav-drawer-buttons';
import { MobileMenu } from '@/components/layout/mobile-menu';

const link = 'rounded-md px-3 py-2 font-medium text-white/90 transition hover:bg-white/10 hover:text-white';

export function PublicNav() {
  return (
    <header className="sticky top-0 z-40 bg-[#124E50] text-white shadow-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M3 12L12 4L21 12V20C21 20.5523 20.5523 21 20 21H15V14H9V21H4C3.44772 21 3 20.5523 3 20V12Z" fill="white" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Homeverb</span>
        </Link>

        <form action="/properties" className="hidden flex-1 sm:block">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="text" name="location" aria-label="Search location" placeholder="Location, postcode or keyword" className="w-full rounded-lg border border-white/20 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-white focus:ring-2 focus:ring-white/30" />
          </div>
        </form>

        <nav className="ml-auto hidden items-center gap-0.5 text-sm md:flex">
          <Link href="/properties?listing_type=sale" className={link}>Buy</Link>
          <Link href="/properties?listing_type=rent" className={link}>Rent</Link>
          <Link href="/match" className={link}>Match</Link>
          <Link href="/house-prices" className={`${link} hidden sm:inline-block`}>House prices</Link>
          <Link href="/sold-prices" className={`${link} hidden xl:inline-block`}>Sold prices</Link>
          <Link href="/estate-agents" className={link}>Agents</Link>
          <Link href="/mortgage-calculator" className={`${link} hidden lg:inline-block`}>Mortgages</Link>
          <NavDrawerButtons className="ml-1" />
          <Link href="/dashboard/login" className={`${link} ml-1 border border-white/25`}>For agents</Link>
        </nav>
        <div className="ml-auto flex items-center sm:ml-0 md:hidden"><NavDrawerButtons /><MobileMenu /></div>
      </div>

      <div className="border-t border-white/10 px-4 py-2 sm:hidden">
        <form action="/properties">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="text" name="location" aria-label="Search location" placeholder="Location, postcode or keyword" className="w-full rounded-lg border border-white/20 bg-white py-2.5 pl-9 pr-3 text-base text-slate-900 outline-none placeholder:text-slate-400" />
          </div>
        </form>
      </div>
    </header>
  );
}
