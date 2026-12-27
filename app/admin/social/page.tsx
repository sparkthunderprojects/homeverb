export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { SocialApps } from '@/components/admin/social-apps';

export const metadata = { title: 'Social networks', robots: { index: false } };
const REDIRECT = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/homeverb-social?a=callback`;

export default async function AdminSocialPage() {
  const { supabase, user } = await requireAdmin();
  const { data } = await supabase.rpc('admin_social_apps');
  const by = new Map(((data as any[]) || []).map((r) => [r.platform, r]));
  const rows = [
    { platform: 'meta' as const, label: 'Facebook and Instagram (Meta)', help: 'Create an app at developers.facebook.com (type: Business). Add Facebook Login for Business. Needs these permissions approved: pages_show_list, pages_manage_posts, pages_read_engagement, instagram_basic, instagram_content_publish, instagram_manage_insights, business_management.' },
    { platform: 'x' as const, label: 'X', help: 'Create a project and app at developer.x.com. Turn on OAuth 2.0 (confidential client) with read and write. Use the OAuth 2.0 client ID and client secret, not the API key.' },
    { platform: 'pinterest' as const, label: 'Pinterest', help: 'Create an app at developers.pinterest.com. Needs boards:read, pins:read, pins:write, user_accounts:read. Posting to real accounts needs Pinterest to upgrade the app from trial access.' },
  ].map((r) => ({ ...r, client_id: (by.get(r.platform) as any)?.client_id || '', has_secret: !!(by.get(r.platform) as any)?.has_secret }));
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Social networks</h1>
        <p className="mt-1 text-sm text-slate-600">Paste each network's app keys once. Agents then see a Connect button for that network and post from their listings. Keys stay on the server and cannot be read back here.</p>
        <div className="mt-4 border border-slate-200 bg-white p-4 text-sm text-slate-700" style={{ borderRadius: 3 }}>
          <p className="font-semibold text-slate-900">Redirect address to register with every network</p>
          <p className="mt-1 break-all font-mono text-xs">{REDIRECT}</p>
          <p className="mt-2 text-xs text-slate-500">Each network lets agents connect only after its own review of your app. Until a network approves the extra permissions, only accounts added as testers to your app can connect.</p>
        </div>
        <div className="mt-5"><SocialApps rows={rows} /></div>
      </main>
    </div>
  );
}
