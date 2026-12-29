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
import { styleFor } from '@/components/guides/art';

const TOOL_FOR: Record<string, { t: string; text: string; href: string }> = {
  'stamp-duty-explained': { t: 'Stamp duty calculator', text: 'Works it out for any price, with first-time buyer relief and the extra-home surcharge.', href: '/stamp-duty-calculator' },
};
const TOOL_FOR_CATEGORY: Record<string, { t: string; text: string; href: string }> = {
  Mortgages: { t: 'Mortgage calculator', text: 'Try monthly payments at different rates and terms.', href: '/mortgage-calculator' },
};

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

  const st = styleFor(a.category);
  const tool = TOOL_FOR[a.slug] || TOOL_FOR_CATEGORY[a.category];
  const tocList = (cls: string) => (
    <ul className={cls}>
      {toc.map((t) => <li key={t.id}><a href={`#${t.id}`} className="block border-l-2 border-slate-200 py-2 pl-3.5 text-sm leading-snug text-slate-600 hover:border-teal-600 hover:text-teal-800">{t.text}</a></li>)}
    </ul>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 pb-9 pt-6 sm:px-6 lg:px-10">
            <nav className="text-sm text-slate-500"><Link href="/guides" className="font-medium text-teal-700 hover:underline">Guides</Link> / <Link href={`/guides#${a.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="font-medium text-teal-700 hover:underline">{a.category}</Link>{a.topic && <> / <span>{a.topic}</span></>}</nav>
            <h1 className="mt-4 max-w-4xl text-3xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-4xl lg:text-[46px]">{a.title}</h1>
            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              <span className="rounded-[3px] border px-2.5 py-1 font-semibold" style={{ background: st.chip, color: st.chipText, borderColor: st.mid + '55' }}>Checked {longDate(a.checked_on)}</span>
              {a.scope && <span className="rounded-[3px] border border-slate-300 bg-slate-50 px-2.5 py-1 text-slate-700">{a.scope}</span>}
              <span className="rounded-[3px] border border-slate-300 bg-slate-50 px-2.5 py-1 text-slate-700">{readMinutes(a)} min read</span>
            </div>
            {a.intro && <p className="mt-5 max-w-3xl text-xl leading-relaxed text-slate-700"><Inline text={a.intro} /></p>}
          </div>
        </header>

        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[250px_1fr] lg:gap-14 lg:px-10">
          <aside className="lg:sticky lg:top-6 lg:self-start">
            {toc.length > 3 && (
              <nav aria-label="Contents">
                <details className="rounded-[3px] border border-slate-200 bg-white p-4 lg:hidden">
                  <summary className="cursor-pointer list-none text-sm font-bold text-slate-900 marker:hidden">In this guide</summary>
                  {tocList('mt-2')}
                </details>
                <div className="hidden lg:block">
                  <p className="mb-2 text-sm font-bold text-slate-900">In this guide</p>
                  {tocList('')}
                </div>
              </nav>
            )}
            {tool && (
              <div className="mt-6 rounded-[3px] bg-[#124E50] p-4 text-white">
                <p className="text-sm font-bold">{tool.t}</p>
                <p className="mt-1.5 text-sm leading-snug text-teal-50/90">{tool.text}</p>
                <Link href={tool.href} className="mt-3 inline-block rounded-[3px] bg-white px-3.5 py-2 text-sm font-bold text-[#124E50] hover:bg-teal-50">Open calculator</Link>
              </div>
            )}
          </aside>

          <div className="min-w-0 max-w-3xl">
            {a.cover_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.cover_url} alt="" className="mb-6 max-h-96 w-full rounded-[3px] object-cover" />
            )}
            {a.summary?.length > 0 && (
              <div className="rounded-[3px] border border-slate-200 border-l-4 bg-white p-6" style={{ borderLeftColor: st.mid }}>
                <p className="text-sm font-bold" style={{ color: st.chipText }}>In short</p>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-[16.5px] leading-relaxed text-slate-800 marker:text-teal-600">
                  {a.summary.map((s, i) => <li key={i}><Inline text={s} /></li>)}
                </ul>
              </div>
            )}

            <article className="mt-10 [&>h2:first-child]:mt-0"><Markdown source={a.body} /></article>

            {a.faqs?.length > 0 && (
              <section className="mt-14">
                <h2 className="text-[28px] font-extrabold tracking-tight text-slate-900">Common questions</h2>
                <div className="mt-4 space-y-2">
                  {a.faqs.map((f, i) => (
                    <details key={i} className="group rounded-[3px] border border-slate-200 bg-white">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-slate-900 marker:hidden">
                        {f.q}<span className="text-xl leading-none text-teal-600 group-open:hidden" aria-hidden="true">+</span><span className="hidden text-xl leading-none text-teal-600 group-open:inline" aria-hidden="true">&minus;</span>
                      </summary>
                      <p className="px-5 pb-5 leading-relaxed text-slate-700"><Inline text={f.a} /></p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {a.sources?.length > 0 && (
              <section className="mt-14">
                <h2 className="text-[28px] font-extrabold tracking-tight text-slate-900">Sources</h2>
                <div className="mt-4 rounded-[3px] border border-slate-200 bg-white p-6">
                  <ul className="space-y-1.5 text-[15.5px]">
                    {a.sources.map((s, i) => (
                      <li key={i}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline underline-offset-2 hover:text-teal-900">{s.title}</a></li>
                    ))}
                  </ul>
                  <p className="mt-4 border-t border-slate-200 pt-4 text-sm leading-relaxed text-slate-500">This guide is general information, not financial, legal or tax advice. Rules change, so check the sources and speak to a qualified adviser before you decide.</p>
                </div>
              </section>
            )}
          </div>
        </div>

        {related.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-10">
            <h2 className="text-[28px] font-extrabold tracking-tight text-slate-900">Keep reading</h2>
            <ul className="mt-4 grid gap-4 md:grid-cols-3">
              {related.slice(0, 3).map((r) => (
                <li key={r.slug}><Link href={`/guides/${r.slug}`} className="block h-full rounded-[3px] border border-slate-200 bg-white p-5 transition hover:border-teal-500"><p className="text-lg font-bold leading-snug text-slate-900">{r.title}</p><p className="mt-2 text-sm leading-snug text-slate-600">{r.description}</p></Link></li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
