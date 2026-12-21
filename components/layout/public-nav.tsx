import Link from 'next/link';
import { Search } from 'lucide-react';
import { NavDrawerButtons } from '@/components/layout/nav-drawer-buttons';
import { HomeverbLogo } from '@/components/brand/logo';
import { MobileMenu } from '@/components/layout/mobile-menu';
import { AccountLink } from '@/components/layout/account-link';

const link = 'rounded-md px-3 py-2 font-medium text-white/90 transition hover:bg-white/10 hover:text-white';

export function PublicNav() {
  return (
    <header className="sticky top-0 z-40 bg-[#124E50] text-white shadow-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Homeverb home">
          <HomeverbLogo tone="light" height={30} />
        </Link>

        <form action="/properties" className="hidden flex-1 sm:block">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="text" name="location" aria-label="Search location" placeholder="Try '3 bed house in Leeds under £350k'" className="w-full rounded-lg border border-white/20 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-white focus:ring-2 focus:ring-white/30" />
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
          <AccountLink className={link} />
          <Link href="/dashboard/login" className={`${link} ml-1 border border-white/25`}>For agents</Link>
        </nav>
        <div className="ml-auto flex items-center sm:ml-0 md:hidden"><NavDrawerButtons /><MobileMenu /></div>
      </div>

      <div className="border-t border-white/10 px-4 py-2 sm:hidden">
        <form action="/properties">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="text" name="location" aria-label="Search location" placeholder="Try '3 bed house in Leeds under £350k'" className="w-full rounded-lg border border-white/20 bg-white py-2.5 pl-9 pr-3 text-base text-slate-900 outline-none placeholder:text-slate-400" />
          </div>
        </form>
      </div>
    </header>
  );
}
