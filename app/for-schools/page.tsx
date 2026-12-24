export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SchoolFinder } from '@/components/schools/school-finder';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { loadSchool, schoolPath } from '@/lib/schools';

export const metadata: Metadata = {
  title: 'For schools: manage your school page | Homeverb',
  description: 'Every school in England, Scotland and Wales has a page on Homeverb. Claim yours to add a description, open days, admissions links, clubs, facilities and photos of your buildings.',
  alternates: { canonical: '/for-schools' },
};

export default async function ForSchools() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  let mine: { id: string; school_id: string; status: string; name: string }[] = [];
  if (user) {
    const { data } = await supabase.from('school_claims').select('id, school_id, status').eq('user_id', user.id).order('created_at', { ascending: false });
    mine = await Promise.all((data || []).map(async (c: any) => ({ ...c, name: (await loadSchool(c.school_id))?.n || c.school_id })));
  }
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Manage your school&apos;s page on Homeverb</h1>
        <p className="mt-3 text-slate-700">
          Families searching for homes look at the schools nearby. Every state and grant-aided school in England, Scotland and Wales, and independent schools in England, already has a page here, built from public government data. Claiming it is free. Once approved, you can add:
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>a short description, clubs and facilities</li>
          <li>open days and events</li>
          <li>links to your admissions information and prospectus, and an admissions contact</li>
          <li>your logo and photos of your buildings and grounds</li>
        </ul>
        <p className="mt-3 text-sm text-slate-600">
          Everything you add is checked by us before it appears, and photos must not show children. The facts from government data stay as they are and are labelled as such.
          Read the <Link href="/terms/schools" className="font-semibold text-teal-800 hover:underline">Terms for schools</Link>.
        </p>

        {mine.length > 0 && (
          <section className="mt-8">
            <h2 className="text-lg font-bold text-slate-900">Your schools</h2>
            <ul className="mt-2 divide-y divide-slate-200 border border-slate-200 bg-white">
              {mine.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <Link href={`/for-schools/${m.school_id}`} className="text-sm font-semibold text-teal-800 hover:underline">{m.name}</Link>
                  <span className="text-xs text-slate-600">{m.status === 'approved' ? 'Approved' : m.status === 'pending' ? 'Waiting for review' : 'Not approved'}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900">Find your school</h2>
          <p className="mt-1 text-sm text-slate-600">Enter your school&apos;s postcode and choose it from the list. You can also open your school&apos;s page and use the link at the bottom.</p>
          <SchoolFinder />
        </section>
        {!user && (
          <p className="mt-8 text-sm text-slate-600">
            You will need to <Link href="/login?redirect=/for-schools" className="font-semibold text-teal-800 hover:underline">sign in or create an account</Link> and confirm your email address before you can ask to manage a page.
          </p>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
