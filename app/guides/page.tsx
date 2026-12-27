export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ARTICLE_LIST_COLUMNS, DEFAULT_CATEGORIES, longDate } from '@/lib/guides/types';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Property guides: buying, selling and renting | Homeverb',
  description: 'Plain-English guides to stamp duty, first-time buyer help, selling costs, capital gains tax and renting rights, checked against official sources.',
  alternates: { canonical: `${SITE_URL}/guides` },
};

const START_HERE = ['first-time-buyer-guide', 'selling-your-house-step-by-step', 'how-to-rent-a-home-checklist', 'stamp-duty-explained'];

export default async function GuidesPage() {
  const sb = createPublicClient();
  const { data } = await sb.from('articles').select(ARTICLE_LIST_COLUMNS).eq('status', 'published').order('sort_order').order('title').limit(300);
  const list = (data || []) as any[];
  const cats = [...DEFAULT_CATEGORIES.filter((c) => list.some((a) => a.category === c)), ...Array.from(new Set(list.map((a) => a.category))).filter((c) => !DEFAULT_CATEGORIES.includes(c))];
  const start = START_HERE.map((s) => list.find((a) => a.slug === s)).filter(Boolean) as any[];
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
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Property guides</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Straight answers on buying, selling and renting. Every guide shows when its figures were last checked and links to the official source.</p>

        {list.length === 0 && <p className="mt-10 rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">Guides are on their way.</p>}

        {list.length > 0 && (
          <nav aria-label="Guide categories" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-y border-slate-200 py-3 text-sm">
            {cats.map((c) => <a key={c} href={`#${c.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="font-medium text-teal-700 hover:underline">{c}</a>)}
          </nav>
        )}

        {start.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-bold text-slate-900">Start here</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {start.map((a) => (
                <li key={a.slug}>
                  <Link href={`/guides/${a.slug}`} className="block h-full rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-400">
                    <p className="text-xs font-medium text-teal-700">{a.category}</p>
                    <p className="mt-1 font-semibold text-slate-900">{a.title}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {cats.map((c) => (
          <section key={c} id={c.toLowerCase().replace(/[^a-z0-9]+/g, '-')} className="mt-12 scroll-mt-20">
            <h2 className="border-b border-slate-200 pb-2 text-2xl font-bold tracking-tight text-slate-900">{c}</h2>
            {topicsOf(c).map((g) => (
              <div key={g.topic || 'other'} className="mt-6">
                {g.topic && <h3 className="text-base font-semibold text-slate-800">{g.topic}</h3>}
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {g.items.map((a) => (
                    <li key={a.slug}>
                      <Link href={`/guides/${a.slug}`} className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-400">
                        <h4 className="font-semibold text-slate-900">{a.title}</h4>
                        <p className="mt-1 flex-1 text-sm text-slate-600">{a.description}</p>
                        <p className="mt-2 text-xs text-slate-500">Checked {longDate(a.checked_on)}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </main>
      <PublicFooter />
    </div>
  );
}
