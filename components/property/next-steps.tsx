'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { NearFirm } from '@/lib/next-steps';
import { safeUrl } from '@/lib/conveyancers';

function Col({ title, firms, sort, seeAll, seeAllHref }: { title: string; firms: NearFirm[]; sort: 'near' | 'az'; seeAll: string; seeAllHref: string }) {
  const list = [...firms].sort((a, z) => (sort === 'az' ? a.name.localeCompare(z.name) : a.miles - z.miles));
  return (
    <div className="min-w-0">
      <h4 className="text-base font-semibold text-slate-900">{title}</h4>
      <ul className="mt-2 divide-y divide-slate-100">
        {list.map((f) => {
          const site = safeUrl(f.website);
          return (
            <li key={f.id} className="py-3">
              <div className="flex items-baseline justify-between gap-3">
                <Link href={f.href} className="font-medium text-slate-900 hover:text-teal-700">{f.name}</Link>
                <span className="shrink-0 text-xs text-slate-500">{f.miles < 0.1 ? 'under 0.1' : f.miles.toFixed(1)} mi</span>
              </div>
              <p className="text-xs text-slate-500">{[f.place, f.ref].filter(Boolean).join(' · ')}</p>
              <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
                {f.phone && <a href={`tel:${f.phone.replace(/\s+/g, '')}`} className="font-medium text-teal-700 hover:underline">Call</a>}
                {site && <a href={site} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-teal-700 hover:underline">Website</a>}
                <Link href={f.href} className="font-medium text-teal-700 hover:underline">Details</Link>
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-1 text-sm"><Link href={seeAllHref} className="font-semibold text-teal-700 hover:underline">{seeAll}</Link></p>
    </div>
  );
}

export function NextStepsList({ out, conveyancers, brokers }: { out: string; conveyancers: NearFirm[]; brokers: NearFirm[] }) {
  const [sort, setSort] = useState<'near' | 'az'>('near');
  const both = conveyancers.length > 0 && brokers.length > 0;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6" aria-labelledby="next-steps-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="next-steps-h" className="text-sm font-semibold uppercase tracking-wide text-slate-500">Next steps near this home</h3>
        <div className="inline-flex overflow-hidden rounded-md border border-slate-300 text-xs font-semibold" role="group" aria-label="Order firms">
          <button type="button" aria-pressed={sort === 'near'} onClick={() => setSort('near')} className={`px-3 py-1.5 ${sort === 'near' ? 'bg-[#124E50] text-white' : 'text-slate-600 hover:bg-slate-50'}`}>Nearest first</button>
          <button type="button" aria-pressed={sort === 'az'} onClick={() => setSort('az')} className={`px-3 py-1.5 ${sort === 'az' ? 'bg-[#124E50] text-white' : 'text-slate-600 hover:bg-slate-50'}`}>A to Z</button>
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-600">Firms with an office near {out}. Homeverb does not recommend or rank anyone.</p>
      <p className="mt-3 rounded-md bg-slate-100 px-3 py-2 text-sm text-slate-700">Contacting a firm is up to you. We never pass your details to a firm you have not chosen.</p>
      <div className={`mt-4 grid gap-6 ${both ? 'md:grid-cols-2 md:divide-x md:divide-slate-200 [&>*:nth-child(2)]:md:pl-6' : ''}`}>
        {brokers.length > 0 && <Col title="Mortgage brokers" firms={brokers} sort={sort} seeAll="See all mortgage brokers" seeAllHref="/mortgage-brokers" />}
        {conveyancers.length > 0 && <Col title="Conveyancers" firms={conveyancers} sort={sort} seeAll={`See all conveyancers in ${out}`} seeAllHref={`/conveyancers?q=${encodeURIComponent(out)}`} />}
      </div>
      <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">Being listed is not an endorsement and Homeverb does not check the quality of any firm&apos;s advice or service. Check a firm is regulated, and compare quotes, before you instruct anyone. Firms can <Link href="/conveyancers/join" className="text-teal-700 hover:underline">join or claim their page</Link>.</p>
    </section>
  );
}
