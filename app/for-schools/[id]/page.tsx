export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { ClaimSchool } from '@/components/schools/claim-school';
import { SchoolEditor } from '@/components/schools/school-editor';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { loadSchool, schoolPath, type SchoolImage, type SchoolProfile } from '@/lib/schools';

export const metadata: Metadata = { title: 'Manage your school page | Homeverb', robots: { index: false, follow: false } };

export default async function ManageSchool({ params }: { params: { id: string } }) {
  if (!/^[eswn]\d{1,9}$/.test(params.id)) notFound();
  const school = await loadSchool(params.id);
  if (!school) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const here = `/for-schools/${params.id}`;

  let claim: { status: string } | null = null;
  let approvedElsewhere = false;
  if (user) {
    const { data } = await supabase.from('school_claims').select('status').eq('school_id', params.id).eq('user_id', user.id).maybeSingle();
    claim = data;
    if (!claim) {
      const { data: pub } = await supabase.from('school_public').select('school_id').eq('school_id', params.id).maybeSingle();
      approvedElsewhere = !!pub;
    }
  }

  let editor: React.ReactNode = null;
  if (claim?.status === 'approved') {
    const [{ data: prof }, { data: imgs }] = await Promise.all([
      supabase.from('school_profiles').select('draft, published, status, review_note').eq('school_id', params.id).maybeSingle(),
      supabase.from('school_images').select('id, url, kind, caption, status').eq('school_id', params.id).order('created_at'),
    ]);
    editor = (
      <SchoolEditor
        schoolId={params.id}
        draft={(prof?.draft || {}) as SchoolProfile}
        status={prof?.status || 'draft'}
        reviewNote={prof?.review_note || null}
        hasPublished={!!prof?.published}
        images={(imgs || []) as SchoolImage[]}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p className="text-sm text-slate-500"><Link href="/for-schools" className="hover:underline">For schools</Link> / {school.n}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{school.n}</h1>
        <p className="text-sm text-slate-600">{[...(school.ad1 || []), school.pc].filter(Boolean).join(', ')} · <Link href={schoolPath(school.n, params.id)} className="font-semibold text-teal-800 hover:underline">View public page</Link></p>

        {!user && (
          <div className="mt-6 border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-700">Sign in, or create an account and confirm your email address, to ask to manage this page.</p>
            <Link href={`/login?redirect=${encodeURIComponent(here)}`} className="mt-3 inline-block rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white">Sign in or create an account</Link>
          </div>
        )}
        {user && !claim && approvedElsewhere && (
          <p className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">This page is already managed by someone at the school. If that is a mistake, contact us through the details on our <Link href="/legal" className="font-semibold underline">legal page</Link>.</p>
        )}
        {user && !claim && !approvedElsewhere && <ClaimSchool schoolId={params.id} email={user.email || ''} />}
        {claim?.status === 'pending' && <p className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">Your request is waiting for review. Check this page later to see the result.</p>}
        {claim?.status === 'rejected' && <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">Your request was not approved. If you think that is wrong, contact us and tell us your role at the school.</p>}
        {editor}
      </main>
      <PublicFooter />
    </div>
  );
}
