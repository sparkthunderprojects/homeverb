export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { Inline, Markdown, headingsOf } from '@/components/guides/markdown';
import { ARTICLE_COLUMNS, longDate, readMinutes, type Article } from '@/lib/guides/types';
import { SITE_URL } from '@/lib/site';

async function load(slug: string): Promise<Article | null> {
  const sb = createPublicClient();
  const { data } = await sb.from('articles').select(ARTICLE_COLUMNS).eq('slug', slug).eq('status', 'published').maybeSingle();
  return (data as Article | null) || null;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const a = await load(params.slug);
  if (!a) return { title: 'Guide not found | Homeverb', robots: { index: false } };
  const url = `${SITE_URL}/guides/${a.slug}`;
  return {
    title: `${a.title} | Homeverb`,
    description: a.description,
    alternates: { canonical: url },
    openGraph: { type: 'article', url, title: a.title, description: a.description, siteName: 'Homeverb', ...(a.cover_url ? { images: [a.cover_url] } : {}), publishedTime: a.published_at || undefined, modifiedTime: a.updated_at },
    twitter: { card: a.cover_url ? 'summary_large_image' : 'summary', title: a.title, description: a.description },
  };
}

export default async function GuidePage({ params }: { params: { slug: string } }) {
  const a = await load(params.slug);
  if (!a) notFound();

  let related: { slug: string; title: string; description: string }[] = [];
  if (a.related?.length) {
    const { data } = await createPublicClient().from('articles').select('slug,title,description').eq('status', 'published').in('slug', a.related.slice(0, 6));
    related = (data || []) as any[];
  }

  const url = `${SITE_URL}/guides/${a.slug}`;
  const toc = headingsOf(a.body);
  const jsonLd: any[] = [
    {
      '@context': 'https://schema.org', '@type': 'Article',
      headline: a.title, description: a.description, mainEntityOfPage: url,
      datePublished: a.published_at || a.created_at, dateModified: a.updated_at,
      ...(a.cover_url ? { image: [a.cover_url] } : {}),
      author: { '@type': 'Organization', name: 'Homeverb' },
      publisher: { '@type': 'Organization', name: 'Homeverb', url: SITE_URL },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Homeverb', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE_URL}/guides` },
        { '@type': 'ListItem', position: 3, name: a.title, item: url },
      ],
    },
  ];
  if (a.faqs?.length) {
    jsonLd.push({
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: a.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '') } })),
    });
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <nav className="mb-4 text-sm text-slate-500"><Link href="/guides" className="font-medium text-teal-700 hover:underline">Guides</Link> / <span>{a.category}</span></nav>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{a.title}</h1>
        <p className="mt-3 text-sm text-slate-500">
          {a.scope && <>{a.scope} · </>}Figures and rules checked {longDate(a.checked_on)} · {readMinutes(a)} min read
        </p>
        {a.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={a.cover_url} alt="" className="mt-6 max-h-96 w-full rounded-xl object-cover" />
        )}
        {a.intro && <p className="mt-6 text-lg leading-relaxed text-slate-700"><Inline text={a.intro} /></p>}

        {a.summary?.length > 0 && (
          <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50 p-5">
            <p className="font-semibold text-teal-900">In short</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-700 marker:text-teal-600">
              {a.summary.map((s, i) => <li key={i}><Inline text={s} /></li>)}
            </ul>
          </div>
        )}

        {toc.length > 3 && (
          <nav aria-label="Contents" className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm font-semibold text-slate-900">In this guide</p>
            <ul className="mt-2 space-y-1 text-sm">
              {toc.map((t) => <li key={t.id}><a href={`#${t.id}`} className="text-teal-700 hover:underline">{t.text}</a></li>)}
            </ul>
          </nav>
        )}

        <article><Markdown source={a.body} /></article>

        {a.faqs?.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Common questions</h2>
            <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {a.faqs.map((f, i) => (
                <details key={i} className="group p-4">
                  <summary className="cursor-pointer list-none font-semibold text-slate-900 marker:hidden">{f.q}</summary>
                  <p className="mt-2 leading-relaxed text-slate-700"><Inline text={f.a} /></p>
                </details>
              ))}
            </div>
          </section>
        )}

        {a.sources?.length > 0 && (
          <section className="mt-12">
            <h2 className="text-lg font-bold text-slate-900">Sources</h2>
            <ul className="mt-3 space-y-1 text-sm">
              {a.sources.map((s, i) => (
                <li key={i}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline underline-offset-2 hover:text-teal-900">{s.title}</a></li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-slate-500">This guide is general information, not financial, legal or tax advice. Rules change, so check the sources and speak to a qualified adviser before you decide.</p>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="text-lg font-bold text-slate-900">Keep reading</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {related.map((r) => (
                <li key={r.slug}><Link href={`/guides/${r.slug}`} className="block h-full rounded-xl border border-slate-200 bg-white p-4 hover:border-teal-400"><p className="font-semibold text-slate-900">{r.title}</p><p className="mt-1 text-sm text-slate-600">{r.description}</p></Link></li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
