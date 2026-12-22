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

export default async function GuidesPage() {
  const sb = createPublicClient();
  const { data } = await sb.from('articles').select(ARTICLE_LIST_COLUMNS).eq('status', 'published').order('published_at', { ascending: false }).limit(300);
  const list = (data || []) as any[];
  const cats = [...DEFAULT_CATEGORIES.filter((c) => list.some((a) => a.category === c)), ...Array.from(new Set(list.map((a) => a.category))).filter((c) => !DEFAULT_CATEGORIES.includes(c))];

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Property guides</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Straight answers on buying, selling and renting. Every guide shows when its figures were last checked and where they came from.</p>

        {list.length === 0 && <p className="mt-10 rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">Guides are on their way.</p>}

        {cats.map((c) => (
          <section key={c} className="mt-10">
            <h2 className="text-xl font-bold text-slate-900">{c}</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {list.filter((a) => a.category === c).map((a) => (
                <li key={a.slug}>
                  <Link href={`/guides/${a.slug}`} className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-teal-400 hover:shadow-sm">
                    {a.cover_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={a.cover_url} alt="" loading="lazy" className="h-40 w-full object-cover" />
                    )}
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-semibold text-slate-900">{a.title}</h3>
                      <p className="mt-1.5 flex-1 text-sm text-slate-600">{a.description}</p>
                      <p className="mt-3 text-xs text-slate-500">Checked {longDate(a.checked_on)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <PublicFooter />
    </div>
  );
}
