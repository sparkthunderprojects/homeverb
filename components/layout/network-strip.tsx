/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { HomeverbLogo } from '@/components/brand/logo';

/** Full-width "Our sites" band at the top of the footer: one white logo tile per live site, so each logo reads on the dark footer. */
export function NetworkStrip() {
  const tile = 'flex h-[84px] items-center justify-center bg-white px-6';
  return (
    <div className="border-b border-white/10">
      <div className="mx-auto max-w-7xl px-4 py-[34px] sm:px-6 lg:px-8">
        <div className="mb-[18px] flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[17px] font-bold text-white">Our sites</p>
          <p className="text-sm text-slate-400">Independent UK-built websites · <Link href="/our-sites" className="underline-offset-2 hover:text-white hover:underline">See all our sites</Link></p>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          <div>
            <Link href="/" className={`${tile} transition hover:shadow-lg`} style={{ borderRadius: 8 }} aria-label="Homeverb: property search and sold prices"><HomeverbLogo height={30} /></Link>
            <p className="mt-2 text-center text-xs text-slate-400">Property search and sold prices</p>
          </div>
          <div>
            <a href="https://roomverb.co.uk" target="_blank" rel="noopener" className={`${tile} transition hover:shadow-lg`} style={{ borderRadius: 8 }} aria-label="Roomverb: rooms to rent and flatshares"><img src="/brand/roomverb-logo.png" alt="Roomverb" height={44} width={158} style={{ height: 44, width: 'auto' }} loading="lazy" /></a>
            <p className="mt-2 text-center text-xs text-slate-400">Rooms and flatshares</p>
          </div>
          <div>
            <div className={tile} style={{ borderRadius: 8 }} role="img" aria-label="Traderverb, coming soon" title="Coming soon"><img src="/brand/traderverb-logo-v2.png" alt="" height={56} width={310} style={{ height: 56, width: 'auto' }} loading="lazy" /></div>
            <p className="mt-2 text-center text-xs text-slate-400">Coming soon</p>
          </div>
          <div>
            <div className={tile} style={{ borderRadius: 8 }} role="img" aria-label="Stayfect, coming soon" title="Coming soon"><img src="/brand/stayfect-logo-v2.png" alt="" height={50} width={216} style={{ height: 50, width: 'auto' }} loading="lazy" /></div>
            <p className="mt-2 text-center text-xs text-slate-400">Coming soon</p>
          </div>
        </div>
      </div>
    </div>
  );
}
