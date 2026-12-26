export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { ArticleEditor } from '@/components/admin/article-editor';

export default async function NewArticlePage() {
  const { supabase, user, admin } = await requireAdmin();
  const { data } = await supabase.from('articles').select('slug,title').order('title').limit(500);
  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      <AdminNav userEmail={user.email || ''} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">New article</h1>
        <ArticleEditor article={null} others={(data || []) as any[]} authorName={admin.name || ''} />
      </div>
    </div>
  );
}
