import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { LEGAL_UPDATED } from '@/lib/site';
import { LEGAL } from '@/lib/legal';

const CSS =
  '[&_h2]:mt-9 [&_h2]:scroll-mt-24 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-slate-900 [&_h3]:mt-5 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-slate-900 ' +
  '[&_p]:mt-2 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-slate-700 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_ul]:text-sm [&_ul]:leading-relaxed [&_ul]:text-slate-700 ' +
  '[&_ol]:mt-2 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_ol]:text-sm [&_ol]:leading-relaxed [&_ol]:text-slate-700 [&_a]:font-semibold [&_a]:text-teal-800 [&_a]:underline-offset-2 hover:[&_a]:underline ' +
  '[&_table]:mt-3 [&_table]:w-full [&_table]:text-left [&_table]:text-xs [&_th]:border-b [&_th]:border-slate-300 [&_th]:py-2 [&_th]:pr-3 [&_th]:font-semibold [&_th]:text-slate-900 [&_td]:border-b [&_td]:border-slate-200 [&_td]:py-2 [&_td]:pr-3 [&_td]:align-top [&_td]:text-slate-700';

/** Shared layout for the legal pages. */
export function LegalPage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">Last updated {LEGAL_UPDATED}</p>
        {intro && <p className="mt-4 text-slate-700">{intro}</p>}
        <div className={`mt-2 ${CSS}`}>{children}</div>
        <p className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-500">
          {LEGAL.name}
          {LEGAL.companyNumber ? `, company number ${LEGAL.companyNumber}` : ''}
          {LEGAL.address ? `, ${LEGAL.address}` : ''}.
          {LEGAL.email && (
            <>
              {' '}Contact: <a href={`mailto:${LEGAL.email}`} className="font-semibold text-teal-800 hover:underline">{LEGAL.email}</a>.
            </>
          )}
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}

/** "email us" link that only shows when an address is set. */
export function Contact({ subject }: { subject?: string }) {
  if (!LEGAL.email) return <span>the contact address shown at the bottom of this page</span>;
  return <a href={`mailto:${LEGAL.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`}>{LEGAL.email}</a>;
}
