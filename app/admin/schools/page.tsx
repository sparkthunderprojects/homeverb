export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { SchoolReview, type ClaimRow, type ImageRow, type ProfileRow } from '@/components/schools/school-review';
import { emailMatchesSchool, loadSchool, schoolPath } from '@/lib/schools';

export default async function AdminSchools() {
  const { supabase, user } = await requireAdmin();
  const [{ data: claims }, { data: approved }, { data: profiles }, { data: images }] = await Promise.all([
    supabase.from('school_claims').select('id, school_id, claimant_email, role_note, created_at').eq('status', 'pending').order('created_at').limit(100),
    supabase.from('school_claims').select('id, school_id, claimant_email, created_at').eq('status', 'approved').order('reviewed_at', { ascending: false }).limit(200),
    supabase.from('school_profiles').select('school_id, draft, submitted_at').eq('status', 'pending').order('submitted_at').limit(100),
    supabase.from('school_images').select('id, school_id, kind, url, caption').eq('status', 'pending').order('created_at').limit(100),
  ]);
  const ids = Array.from(new Set([...(claims || []), ...(approved || []), ...(profiles || []), ...(images || [])].map((r: any) => r.school_id as string)));
  const recs = Object.fromEntries(await Promise.all(ids.map(async (id) => [id, await loadSchool(id)] as const)));
  const info = (id: string) => ({ name: recs[id]?.n || id, path: recs[id] ? schoolPath(recs[id]!.n, id) : '/schools', website: recs[id]?.w || '' });

  const claimRows: ClaimRow[] = (claims || []).map((c: any) => ({ id: c.id, school_id: c.school_id, ...info(c.school_id), email: c.claimant_email, note: c.role_note, match: emailMatchesSchool(c.claimant_email, recs[c.school_id]?.w), created_at: c.created_at }));
  const approvedRows: ClaimRow[] = (approved || []).map((c: any) => ({ id: c.id, school_id: c.school_id, ...info(c.school_id), email: c.claimant_email, note: null, match: true, created_at: c.created_at }));
  const profileRows: ProfileRow[] = (profiles || []).map((p: any) => ({ school_id: p.school_id, ...info(p.school_id), draft: p.draft || {}, submitted_at: p.submitted_at }));
  const imageRows: ImageRow[] = (images || []).map((i: any) => ({ id: i.id, school_id: i.school_id, ...info(i.school_id), url: i.url, kind: i.kind, caption: i.caption }));

  return (
    <div className="min-h-screen bg-slate-100">
      <AdminNav userEmail={user.email || ''} />
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Schools</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">Claims, page text and images that need your approval before they go live.</p>
        <SchoolReview claims={claimRows} profiles={profileRows} images={imageRows} approved={approvedRows} />
      </div>
    </div>
  );
}
