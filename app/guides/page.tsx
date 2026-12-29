export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ARTICLE_LIST_COLUMNS, DEFAULT_CATEGORIES, longDate } from '@/lib/guides/types';
import { SITE_URL } from '@/lib/site';
import { HeroArt, MiniHouses, styleFor } from '@/components/guides/art';
import { GuideSearch } from '@/components/guides/guide-search';

export const metadata: Metadata = {
  title: 'Property guides: buying, selling and renting | Homeverb',
  description: 'Plain-English guides to stamp duty, first-time buyer help, selling costs, capital gains tax and renting rights, checked against official sources.',
  alternates: { canonical: `${SITE_URL}/guides` },
};

const START_HERE: (string | RegExp)[] = ['first-time-buyer-guide', 'stamp-duty-explained', /deposit/i, 'selling-your-house-step-by-step', 'how-to-rent-a-home-checklist', /survey/i];
const PATHS = [
  { title: "I'm saving for my first home", text: 'Deposits, schemes, and what to budget', href: '/guides/first-time-buyer-guide', cat: 'Buying' },
  { title: "I've found a home to buy", text: 'Offers, surveys, conveyancing, completion', href: '#buying', cat: 'Buying' },
  { title: "I'm selling my home", text: 'Agents, getting ready, costs and tax', href: '#selling', cat: 'Selling' },
  { title: "I'm renting a home", text: 'Your rights, deposits and checklists', href: '#renting', cat: 'Renting' },
];
const PATH_STYLE = [
  { bg: '#d9f2ee', t: '#124E50', m: '#0d9488' }, { bg: '#fde7c2', t: '#8a4b08', m: '#d97706' },
  { bg: '#dcebf7', t: '#1e4e79', m: '#3b82c4' }, { bg: '#fbe0d8', t: '#9a3a22', m: '#e0684a' },
];
const idOf = (c: string) => c.toLowerCase().replace(/[^a-z0-9]+/g, '-');


export default async function GuidesPage() {
  const sb = createPublicClient();
  const { data } = await sb.from('articles').select(ARTICLE_LIST_COLUMNS).eq('status', 'published').order('sort_order').order('title').limit(300);
  const list = (data || []) as any[];
  const cats = [...DEFAULT_CATEGORIES.filter((c) => list.some((a) => a.category === c)), ...Array.from(new Set(list.map((a) => a.category))).filter((c) => !DEFAULT_CATEGORIES.includes(c))];
  const start: any[] = [];
  for (const s of START_HERE) {
    const hit = list.find((a) => (typeof s === 'string' ? a.slug === s : s.test(a.title)) && !start.includes(a));
    if (hit) start.push(hit);
  }
  const topicsOf = (c: string) => {
    const inCat = list.filter((a) => a.category === c);
    const names = Array.from(new Set(inCat.map((a) => a.topic || '')));
    return names.map((t) => ({ topic: t, items: inCat.filter((a) => (a.topic || '') === t) }));
  };
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Property guides', url: `${SITE_URL}/guides`,
    mainEntity: { '@type': 'ItemList', itemListElement: list.slice(0, 100).map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/guides/${a.slug}`, name: a.title })) },
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main>
        <section className="bg-[#eaf6f4]">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pt-12 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:px-10 lg:pt-14">
            <div className="pb-10 lg:pb-14">
              <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-[#124E50] sm:text-5xl lg:text-[56px]">Property guides that say it plainly</h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-700">Buying, selling or renting for the first time? Start with where you are and we will point you to the right guide. Every one shows when its figures were last checked.</p>
              <GuideSearch items={list.map((a) => ({ slug: a.slug, title: a.title, category: a.category }))} />
            </div>
            <div className="hidden self-end lg:block"><HeroArt /></div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-10">
          {list.length === 0 && <p className="mt-10 rounded-[3px] border border-slate-200 bg-white p-8 text-center text-slate-500">Guides are on their way.</p>}

          {list.length > 0 && (
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PATHS.map((p, i) => {
                const st = PATH_STYLE[i];
                return (
                  <li key={p.title}>
                    <Link href={p.href} className="block h-full rounded-[3px] p-5 transition hover:brightness-95" style={{ background: st.bg }}>
                      <MiniHouses main={st.m} accent={st.m} width={84} />
                      <p className="mt-3 text-xl font-extrabold leading-tight tracking-tight" style={{ color: st.t }}>{p.title}</p>
                      <p className="mt-2 text-sm leading-snug text-slate-700">{p.text}</p>
                      <p className="mt-4 text-sm font-bold" style={{ color: st.t }}>See the guides</p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {start.length > 0 && (
            <section className="mt-14">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Good places to start</h2>
              <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {start.map((a) => {
                  const st = styleFor(a.category);
                  return (
                    <li key={a.slug}>
                      <Link href={`/guides/${a.slug}`} className="block h-full rounded-[3px] border border-slate-200 bg-white p-5 transition hover:border-teal-500">
                        <span className="rounded-[3px] px-2 py-1 text-xs font-bold" style={{ background: st.chip, color: st.chipText }}>{a.category}</span>
                        <p className="mt-3 text-lg font-bold leading-snug tracking-tight text-slate-900">{a.title}</p>
                        <p className="mt-3 text-xs text-slate-500">Checked {longDate(a.checked_on)}</p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {cats.map((c) => {
            const st = styleFor(c);
            const inCat = list.filter((a) => a.category === c);
            const shown = inCat.slice(0, 3);
            const rest = inCat.slice(3);
            return (
              <section key={c} id={idOf(c)} className="mt-16 scroll-mt-20">
                <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">{c}</h2>
                <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {shown.map((a) => (
                    <li key={a.slug}>
                      <Link href={`/guides/${a.slug}`} className="flex h-full flex-col overflow-hidden rounded-[3px] border border-slate-200 bg-white transition hover:border-teal-500">
                        <div className="flex h-28 items-center justify-center" style={{ background: st.bg }}><MiniHouses main={st.fg} accent={st.fg} width={76} /></div>
                        <div className="p-5">
                          <h3 className="text-base font-bold leading-snug text-slate-900">{a.title}</h3>
                          <p className="mt-2 text-sm leading-snug text-slate-600">{a.description}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
                {rest.length > 0 && (
                  <details className="group mt-4 rounded-[3px] border border-slate-200 bg-white">
                    <summary className="cursor-pointer list-none px-5 py-3.5 text-sm font-bold text-teal-700 marker:hidden hover:bg-teal-50">
                      <span className="group-open:hidden">See all {inCat.length} {c.toLowerCase()} guides</span>
                      <span className="hidden group-open:inline">Show fewer</span>
                    </summary>
                    <div className="border-t border-slate-200 px-5 pb-3">
                      {topicsOf(c).map((g) => (
                        <div key={g.topic || 'other'} className="mt-4">
                          {g.topic && <h3 className="border-b border-slate-200 pb-2 text-xs font-bold text-teal-700">{g.topic}</h3>}
                          <ul>
                            {g.items.map((a) => (
                              <li key={a.slug} className="border-b border-slate-100 last:border-0">
                                <Link href={`/guides/${a.slug}`} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-6">
                                  <span><span className="block font-semibold text-slate-900">{a.title}</span><span className="mt-0.5 block text-sm text-slate-600">{a.description}</span></span>
                                  <span className="whitespace-nowrap text-xs text-slate-500">Checked {longDate(a.checked_on)}</span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </section>
            );
          })}

          <section className="mt-16 grid gap-8 rounded-[3px] bg-[#124E50] p-8 text-white lg:grid-cols-[1.3fr_1fr] lg:items-center lg:p-10">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">Checked, dated and sourced</h2>
              <p className="mt-3 leading-relaxed text-teal-50/90">Each guide shows the date its figures and rules were last checked and links to GOV.UK or the official source. They are general information, not financial, legal or tax advice.</p>
            </div>
            <div className="grid gap-2.5">
              {[['Stamp duty calculator', '/stamp-duty-calculator'], ['Mortgage calculator', '/mortgage-calculator'], ['What can I afford?', '/affordability']].map(([t, h]) => (
                <Link key={h} href={h} className="rounded-[3px] bg-white px-4 py-3.5 text-sm font-bold text-[#124E50] hover:bg-teal-50">{t}</Link>
              ))}
            </div>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
