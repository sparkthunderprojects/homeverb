export const runtime = 'edge';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProNav } from '@/components/pro/pro-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SupportChat } from '@/components/support/support-chat';
import { ArticleBody } from '@/components/help/article-body';
import { HELP_ARTICLES, articleBySlug } from '@/lib/help/articles';
import { HELP_CATEGORIES } from '@/lib/help/types';
import { SITE_URL } from '@/lib/site';

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const a = articleBySlug(params.slug);
  if (!a) return { title: 'Help article not found | Homeverb', robots: { index: false } };
  return { title: `${a.title} | Homeverb help`, description: a.summary, alternates: { canonical: `/360/help/${a.slug}` } };
}

export default function HelpArticlePage({ params }: { params: { slug: string } }) {
  const a = articleBySlug(params.slug);
  if (!a) notFound();
  const cat = HELP_CATEGORIES.find((c) => c.key === a.category)!;
  const same = HELP_ARTICLES.filter((x) => x.category === a.category && x.slug !== a.slug);
  const related = (a.related || []).map(articleBySlug).filter(Boolean) as typeof HELP_ARTICLES;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Article', headline: a.title, description: a.summary, mainEntityOfPage: `${SITE_URL}/360/help/${a.slug}`, dateModified: '2026-12-26', author: { '@type': 'Organization', name: 'Homeverb' }, publisher: { '@type': 'Organization', name: 'Homeverb' } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Help centre', item: `${SITE_URL}/help` },
        { '@type': 'ListItem', position: 2, name: a.title, item: `${SITE_URL}/360/help/${a.slug}` },
      ] },
    ],
  };
  return (
    <div className="min-h-screen bg-slate-50">
      <ProNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="mx-auto grid max-w-[1000px] gap-10 px-5 py-9 sm:px-10 lg:grid-cols-[minmax(0,1fr)_260px]">
        <main className="min-w-0">
          <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-600"><a href="/360/help" className="hover:underline">Help centre</a> / {cat.label}</nav>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-slate-900">{a.title}</h1>
          <p className="mb-6 mt-2 text-lg text-slate-600">{a.summary}</p>
          <ArticleBody body={a.body} />
          {related.length > 0 && (
            <section className="mt-10 border-t border-slate-200 pt-5">
              <h2 className="text-lg font-semibold text-slate-900">Related</h2>
              <ul className="mt-2 space-y-1">{related.map((r) => <li key={r.slug}><a href={`/360/help/${r.slug}`} className="text-teal-800 underline underline-offset-2">{r.title}</a></li>)}</ul>
            </section>
          )}
          <p className="mt-10 border border-slate-200 bg-white p-4 text-sm text-slate-700" style={{ borderRadius: 3 }}>Still stuck? Use the <b>Help and support</b> button at the bottom right to ask a question. If it cannot be answered there, you can send it to the Homeverb team.</p>
        </main>
        <aside className="text-sm lg:sticky lg:top-5 lg:self-start">
          <p className="mb-2 font-semibold text-slate-900">More in {cat.label}</p>
          {same.map((s) => <a key={s.slug} href={`/360/help/${s.slug}`} className="block border-l border-slate-300 py-1.5 pl-3 text-slate-600 hover:border-[#124E50] hover:text-slate-900">{s.title}</a>)}
          <a href="/360/help" className="mt-3 block text-teal-800 underline">All help articles</a>
        </aside>
      </div>
      <PublicFooter />
      <SupportChat audience={a.audience} />
    </div>
  );
}
