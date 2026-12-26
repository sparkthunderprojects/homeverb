export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SupportChat } from '@/components/support/support-chat';
import { HelpSearch } from '@/components/help/help-search';
import { HELP_ARTICLES } from '@/lib/help/articles';
import { HELP_CATEGORIES } from '@/lib/help/types';

export const metadata: Metadata = {
  title: 'Help centre for estate agents and mortgage brokers | Homeverb',
  description: 'Answers for agencies and brokers on Homeverb: claiming your agency, listings, property feeds, enquiries, viewings, offers, reviews and your public page.',
  alternates: { canonical: '/help' },
};

export default function HelpIndexPage() {
  const slim = HELP_ARTICLES.map((a) => ({ slug: a.slug, title: a.title, summary: a.summary, keywords: a.keywords, category: a.category }));
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <section className="bg-[#124E50] px-5 py-12 text-white sm:px-10">
        <div className="mx-auto max-w-[1000px]">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">Help centre</h1>
          <p className="mb-5 mt-3 max-w-2xl text-lg text-teal-50">Answers for estate agencies and mortgage brokers on Homeverb. Buyers and tenants with a question about a home should use the enquiry form on that listing, which goes straight to the agency.</p>
          <HelpSearch articles={slim} />
        </div>
      </section>
      <main className="mx-auto max-w-[1000px] px-5 py-10 sm:px-10">
        <div className="grid gap-x-10 gap-y-10 md:grid-cols-2">
          {HELP_CATEGORIES.map((c) => (
            <section key={c.key} aria-labelledby={`c-${c.key}`}>
              <h2 id={`c-${c.key}`} className="text-xl font-semibold tracking-tight text-slate-900">{c.label}</h2>
              <p className="mb-2 mt-0.5 text-sm text-slate-600">{c.blurb}</p>
              <ul className="border-t border-slate-200">
                {HELP_ARTICLES.filter((a) => a.category === c.key).map((a) => (
                  <li key={a.slug} className="border-b border-slate-200"><a href={`/help/${a.slug}`} className="block py-2 text-[15px] text-teal-900 hover:underline">{a.title}</a></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-12 border border-slate-200 bg-white p-4 text-sm text-slate-700" style={{ borderRadius: 3 }}>Cannot find it? Use the <b>Help and support</b> button at the bottom right. The assistant answers from these articles and, if it cannot, sends your question to the Homeverb team. For feeds, the full reference is the <a className="text-teal-800 underline" href="/feed-guide">Feed guide</a>.</p>
      </main>
      <PublicFooter />
      <SupportChat audience="agents" />
    </div>
  );
}
