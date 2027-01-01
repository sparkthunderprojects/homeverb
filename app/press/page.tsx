/* eslint-disable @next/next/no-img-element */
export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Press and logos | Homeverb',
  description: 'Logos and short descriptions of Homeverb and Roomverb for people writing about our sites.',
  alternates: { canonical: `${SITE_URL}/press` },
};

const ROWS = [
  { name: 'Homeverb', text: 'Property search, estate agents, sold prices and area guides across the UK.', logo: '/logo.png', bg: '#f1f5f5', file: '/logo.png', file2: { label: 'White text', src: '/logo-light.png' } },
  { name: 'Roomverb', text: 'Rooms to rent and flatshares across the UK.', logo: '/brand/roomverb-logo.png', bg: '#f1f5f5', file: '/brand/roomverb-logo.png', file2: null },
];
const COLOURS = [['#124E50', 'Homeverb teal'], ['#0d3a3c', 'Homeverb dark'], ['#08366b', 'Homeverb logo navy'], ['#04d1c0', 'Homeverb logo aqua'], ['#001f51', 'Roomverb navy'], ['#007bf0', 'Roomverb blue']];

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mb-[18px] border border-[#e3e7e7] bg-white px-[22px] py-5" style={{ borderRadius: 8 }}><h2 className="mb-3 text-[17px] font-bold text-slate-900">{title}</h2>{children}</section>;
}

export default function Press() {
  return (
    <div className="min-h-screen bg-[#f6f7f7]">
      <PublicNav />
      <main className="mx-auto grid max-w-7xl gap-[30px] px-4 py-10 sm:px-6 lg:grid-cols-[1fr_360px] lg:px-12">
        <div>
          <h1 className="mb-1.5 text-[34px] font-bold text-slate-900">Press and partnerships</h1>
          <p className="mb-[26px] max-w-2xl text-base text-[#5b6b6c]">Logos and short descriptions for anyone writing about or working with our sites. See all of them on <Link href="/our-sites" className="font-medium text-teal-700 hover:underline">Our sites</Link>.</p>
          <Box title="Logos and descriptions">
            {ROWS.map((r, i) => (
              <div key={r.name} className={`flex flex-wrap items-center gap-[18px] py-3.5 ${i ? 'border-t border-[#f0f3f3]' : ''}`}>
                <div className="flex h-[70px] w-[170px] items-center justify-center" style={{ background: r.bg, borderRadius: 6 }}><img src={r.logo} alt={`${r.name} logo`} style={{ height: 40, width: 'auto' }} /></div>
                <div className="min-w-[200px] flex-1"><b className="text-[15px] text-slate-900">{r.name}</b><p className="mt-[3px] text-[13.5px] text-[#5b6b6c]">{r.text}</p></div>
                <div className="flex gap-1.5 text-xs font-semibold">
                  <a href={r.file} download className="border border-[#124E50] px-2.5 py-1 text-[#124E50] hover:bg-[#124E50] hover:text-white" style={{ borderRadius: 3 }}>PNG</a>
                  {r.file2 && <a href={r.file2.src} download className="border border-[#124E50] px-2.5 py-1 text-[#124E50] hover:bg-[#124E50] hover:text-white" style={{ borderRadius: 3 }}>PNG ({r.file2.label})</a>}
                </div>
              </div>
            ))}
          </Box>
          <Box title="Using our logos">
            <p className="text-sm leading-relaxed text-[#5b6b6c]">Use each logo as supplied, on a plain background, with clear space around it. Do not change its colours, stretch it or add effects. Figures from our pages can be quoted with a link to the page they came from.</p>
          </Box>
        </div>
        <aside>
          <Box title="Brand colours">
            <div className="flex flex-wrap gap-2.5">{COLOURS.map(([hex, label]) => <div key={hex} className="text-center"><i className="block h-11 w-11 border border-black/10" style={{ background: hex, borderRadius: 6 }} title={label} /><span className="mt-1 block text-[10.5px] text-slate-500">{hex}</span></div>)}</div>
            <p className="mt-3 text-xs text-slate-500">Taken from the logo files.</p>
          </Box>
          <Box title="Our sites">
            <ul className="space-y-2 text-sm">
              <li><a href="https://homeverb.co.uk" className="font-medium text-teal-700 hover:underline">homeverb.co.uk</a> <span className="text-slate-500">· property</span></li>
              <li><a href="https://roomverb.co.uk" target="_blank" rel="noopener" className="font-medium text-teal-700 hover:underline">roomverb.co.uk</a> <span className="text-slate-500">· rooms and flatshares</span></li>
            </ul>
          </Box>
        </aside>
      </main>
      <PublicFooter />
    </div>
  );
}
