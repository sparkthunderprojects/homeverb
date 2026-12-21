import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { CONTACT_EMAIL, LEGAL_UPDATED } from '@/lib/site';

export function LegalPage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">Last updated {LEGAL_UPDATED}</p>
        {intro && <p className="mt-4 text-slate-700">{intro}</p>}
        <div className="mt-2 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-slate-900 [&_p]:mt-2 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-slate-700 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_ul]:text-sm [&_ul]:text-slate-700">{children}</div>
        {CONTACT_EMAIL && <p className="mt-10 text-sm text-slate-700">Questions about this page? Email <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-teal-700 hover:underline">{CONTACT_EMAIL}</a>.</p>}
      </main>
      <PublicFooter />
    </div>
  );
}
