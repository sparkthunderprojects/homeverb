export const runtime = 'edge';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { PlaceReview } from '@/components/places/place-review';
import { PLACE_COLS, type PlaceProfile } from '@/lib/places-profile';

export const metadata = { title: 'Place', robots: { index: false } };
const STATUS: Record<string, string> = { queued: 'In the queue', draft: 'Ready for you to read', approved: 'Live', rejected: 'Rejected' };

export default async function PlaceAdminPage({ params }: { params: { slug: string } }) {
  const { supabase, user } = await requireAdmin();
  const { data } = await supabase.from('place_profiles').select(PLACE_COLS).eq('slug', params.slug).maybeSingle();
  if (!data) notFound();
  const p = data as unknown as PlaceProfile;
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Link href="/admin/places" className="text-sm text-teal-800 hover:underline">All places</Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">{p.name}</h1>
        <p className="mb-6 text-sm text-slate-600">{p.local_authority}, {p.county}. {STATUS[p.status]}.{p.status === 'approved' && <> <Link href={`/place/${p.slug}`} className="text-teal-800 hover:underline" target="_blank">View the live page</Link></>}</p>
        {p.status === 'queued' && !p.review_note && !p.word_count ? <p className="border border-slate-200 bg-white p-4 text-sm text-slate-600">Not written yet. It will be written at a daily run, or move it to the front from the list.</p> : <PlaceReview place={p} />}
      </main>
    </div>
  );
}
