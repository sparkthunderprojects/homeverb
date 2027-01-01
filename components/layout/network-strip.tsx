/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';

/** "Also from the same team" tile in the footer: Roomverb, with a link to the Our sites page. Logo sits on a white tile so it reads on the dark footer. */
export function NetworkStrip() {
  return (
    <div className="flex items-center gap-4 border border-white/20 bg-white/5 px-4 py-3" style={{ borderRadius: 6 }}>
      <a href="https://roomverb.co.uk" target="_blank" rel="noopener" className="flex shrink-0 items-center bg-white px-3 py-2" style={{ borderRadius: 5 }} aria-label="Roomverb: rooms to rent and flatshares">
        <img src="/brand/roomverb-logo.png" alt="Roomverb" height={34} width={122} style={{ height: 34, width: 'auto' }} loading="lazy" />
      </a>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Also from our team</p>
        <p className="text-sm text-white">Rooms to rent and flatshares across the UK</p>
        <Link href="/our-sites" className="text-xs text-slate-300 underline-offset-2 hover:text-white hover:underline">See all our sites</Link>
      </div>
    </div>
  );
}
