import Link from 'next/link';
import { HomeverbLogo } from '@/components/brand/logo';

export function PublicFooter() {
  const col = 'space-y-2 text-sm text-slate-300';
  const h = 'mb-3 text-sm font-semibold text-white';
  return (
    <footer className="mt-16 bg-[#0d3a3c] text-slate-300 print:hidden">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <HomeverbLogo tone="light" height={32} />
          <p className="mt-2 text-sm text-slate-300">Property search, estate agents and mortgage brokers in one place.</p>
        </div>
        <div>
          <p className={h}>Search</p>
          <ul className={col}>
            <li><Link href="/properties" className="hover:text-white">Homes for sale</Link></li>
            <li><Link href="/properties?listing_type=rent" className="hover:text-white">Homes to rent</Link></li>
            <li><Link href="/match" className="hover:text-white">Home match quiz</Link></li>
            <li><Link href="/saved" className="hover:text-white">Saved homes</Link></li>
          </ul>
        </div>
        <div>
          <p className={h}>Tools</p>
          <ul className={col}>
            <li><Link href="/mortgage-calculator" className="hover:text-white">Mortgage calculator</Link></li>
            <li><Link href="/stamp-duty-calculator" className="hover:text-white">Stamp duty calculator</Link></li>
            <li><Link href="/house-prices" className="hover:text-white">House prices by area</Link></li>
            <li><Link href="/sold-prices" className="hover:text-white">Sold house prices</Link></li>
            <li><Link href="/estate-agents" className="hover:text-white">Find an estate agent</Link></li>
          </ul>
        </div>
        <div>
          <p className={h}>For professionals</p>
          <ul className={col}>
            <li><Link href="/dashboard/signup" className="hover:text-white">Claim your agency</Link></li>
            <li><Link href="/dashboard/login" className="hover:text-white">Agent sign in</Link></li>
            <li><Link href="/broker/login" className="hover:text-white">Broker sign in</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-slate-400">
        Listings include sample data while Homeverb is in development. Part of the Sparkthunder family.
      </div>
    </footer>
  );
}
