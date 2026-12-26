export const runtime = 'edge';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { ArticleEditor } from '@/components/admin/article-editor';
import { ARTICLE_COLUMNS, type Article } from '@/lib/guides/types';

export default async function EditArticlePage({ params }: { params: { id: string } }) {
  const { supabase, user, admin } = await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const [{ data: a }, { data: others }] = await Promise.all([
    supabase.from('articles').select(ARTICLE_COLUMNS).eq('id', params.id).maybeSingle(),
    supabase.from('articles').select('slug,title').neq('id', params.id).order('title').limit(500),
  ]);
  if (!a) notFound();
  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      <AdminNav userEmail={user.email || ''} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">Edit article</h1>
        <ArticleEditor article={a as Article} others={(others || []) as any[]} authorName={admin.name || ''} />
      </div>
    </div>
  );
}
