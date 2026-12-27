export const runtime = 'edge';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { longDate } from '@/lib/guides/types';
import { PublishDrafts } from '@/components/admin/publish-drafts';

export default async function AdminArticlesPage() {
  const { supabase, user } = await requireAdmin();
  const { data } = await supabase.from('articles').select('id,slug,title,category,topic,sort_order,status,checked_on,updated_at,published_at').order('category').order('topic').order('sort_order').limit(500);
  const list = (data || []) as any[];
  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      <AdminNav userEmail={user.email || ''} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Articles</h1>
            <p className="mt-1 text-sm text-slate-600">Write and publish guides. Published articles appear on <Link href="/guides" className="font-medium text-teal-700 underline">/guides</Link> and in the sitemap.</p>
          </div>
          <div className="flex items-center gap-3"><PublishDrafts drafts={list.filter((a) => a.status !== 'published').length} /><Link href="/admin/articles/new" className="inline-flex items-center gap-1.5 rounded-[3px] bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"><Plus className="h-4 w-4" />New article</Link></div>
        </div>
        <div className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
          {list.length === 0 ? (
            <p className="p-10 text-center text-sm text-slate-500">No articles yet. Write your first one.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr><th className="px-4 py-3 font-medium">Title</th><th className="px-4 py-3 font-medium">Category</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Checked</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3"><Link href={`/admin/articles/${a.id}`} className="font-medium text-slate-900 hover:text-teal-700">{a.title}</Link><p className="text-xs text-slate-500">/guides/{a.slug}</p></td>
                    <td className="px-4 py-3 text-slate-600">{a.category}{a.topic ? <span className="block text-xs text-slate-400">{a.topic}</span> : null}</td>
                    <td className="px-4 py-3"><span className={`rounded-[3px] px-2 py-0.5 text-xs font-semibold ${a.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>{a.status === 'published' ? 'Published' : 'Draft'}</span></td>
                    <td className="px-4 py-3 text-xs text-slate-500">{longDate(a.checked_on)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
