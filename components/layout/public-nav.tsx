import Link from 'next/link';
import { NavDrawerButtons } from '@/components/layout/nav-drawer-buttons';
import { HomeverbLogo } from '@/components/brand/logo';
import { MobileMenu } from '@/components/layout/mobile-menu';
import { AccountLink } from '@/components/layout/account-link';
import { SignInPanel } from '@/components/auth/signin-panel';

const link = 'rounded-md px-3 py-2 font-medium text-white/90 transition hover:bg-white/10 hover:text-white';

export function PublicNav({ wide = false }: { wide?: boolean } = {}) {
  return (
    <header className="sticky top-0 z-40 bg-[#124E50] text-white shadow-md">
      <div className={`mx-auto flex h-16 items-center gap-4 px-4 sm:px-6 lg:px-8 ${wide ? 'max-w-[1440px]' : 'max-w-7xl'}`}>
        <div className="flex flex-1 items-center">
          <Link href="/" className="flex shrink-0 items-center" aria-label="Homeverb home">
            <HomeverbLogo tone="light" height={30} />
          </Link>
        </div>

        <nav className="hidden items-center gap-0.5 text-sm md:flex" aria-label="Main">
          <Link href="/properties?listing_type=sale" className={link}>Buy</Link>
          <Link href="/properties?listing_type=rent" className={link}>Rent</Link>
          <Link href="/student" className={link}>Student</Link>
          <Link href="/commercial" className={link}>Commercial</Link>
          <Link href="/match" className={link}>Match</Link>
          <Link href="/house-prices" className={`${link} hidden sm:inline-block`}>House prices</Link>
          <Link href="/sold-prices" className={`${link} hidden xl:inline-block`}>Sold prices</Link>
          <Link href="/estate-agents" className={link}>Agents</Link>
          <Link href="/guides" className={`${link} hidden lg:inline-block`}>Guides</Link>
          <Link href="/mortgage-calculator" className={`${link} hidden lg:inline-block`}>Mortgages</Link>
        </nav>
        <div className="hidden flex-1 items-center justify-end gap-0.5 text-sm md:flex">
          <NavDrawerButtons className="ml-1" />
          <AccountLink className={link} />
        </div>
        <div className="flex flex-1 items-center justify-end md:hidden"><NavDrawerButtons /><MobileMenu /></div>
      </div>
      <SignInPanel />
    </header>
  );
}
