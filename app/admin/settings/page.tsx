export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AdminNav } from '@/components/layout/admin-nav';
import { HeroBannerManager } from '@/components/admin/hero-banner-manager';
import { AnalyticsManager } from '@/components/admin/analytics-manager';

export default async function AdminSettingsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/admin/login');

  const { data: adminUser } = await supabase
    .from('platform_admins')
    .select('id, name')
    .eq('id', user.id)
    .maybeSingle();

  if (!adminUser) redirect('/admin/login');

  // Fetch current hero banner setting
  const { data: bannerSetting } = await supabase
    .from('site_settings')
    .select('value, updated_at')
    .eq('key', 'hero_banner_url')
    .maybeSingle();

  const { data: gaSetting } = await supabase.from('site_settings').select('value').eq('key', 'analytics_id').maybeSingle();

  const currentBannerUrl = bannerSetting?.value || null;
  const bannerUpdatedAt = bannerSetting?.updated_at || null;

  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      <AdminNav userEmail={user.email || ''} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage platform-wide configuration
          </p>
        </div>

        <HeroBannerManager
          currentBannerUrl={currentBannerUrl}
          bannerUpdatedAt={bannerUpdatedAt}
        />
        <AnalyticsManager currentId={gaSetting?.value ?? null} />
      </div>
    </div>
  );
}
