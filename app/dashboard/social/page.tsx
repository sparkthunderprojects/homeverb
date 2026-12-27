export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { ConnectButtons, DisconnectButton } from '@/components/dashboard/social-connect';
import { NETWORK_INFO } from '@/lib/social-posts';

export const metadata = { title: 'Social media', robots: { index: false } };
const box = 'border border-slate-200 bg-white p-5';

export default async function SocialPage({ searchParams }: { searchParams: { connected?: string; error?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const [{ data: accs }, { data: ready }, { data: posts }] = await Promise.all([
    supabase.from('social_accounts').select('id, platform, name, status').eq('agent_id', au.agent_id).order('platform'),
    supabase.rpc('social_ready'),
    supabase.from('social_posts').select('id, property_id, status, scheduled_for, posted_at, external_url, error, metrics, properties(title), social_accounts(platform, name)').eq('agent_id', au.agent_id).order('created_at', { ascending: false }).limit(30),
  ]);
  const rows = ((posts as any[]) || []);
  const sum = rows.filter((r) => r.status === 'posted').reduce((t, r) => ({ reach: t.reach + (r.metrics?.reach || 0), likes: t.likes + (r.metrics?.likes || 0), comments: t.comments + (r.metrics?.comments || 0), clicks: t.clicks + (r.metrics?.clicks || 0), n: t.n + 1 }), { reach: 0, likes: 0, comments: 0, clicks: 0, n: 0 });

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-3xl font-semibold text-slate-900">Social media</h1>
        <p className="mt-1 max-w-2xl text-slate-600">Post your homes to your own Facebook Page, Instagram, X and Pinterest from each listing, and see how each post did. Posts go out under your own accounts. Homeverb never posts anything you have not written or approved, and never reads your followers or messages.</p>

        {searchParams.connected && <p className="mt-4 border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900" style={{ borderRadius: 3 }}>Connected {searchParams.connected} {searchParams.connected === '1' ? 'account' : 'accounts'}.</p>}
        {searchParams.error && <p className="mt-4 border border-red-200 bg-red-50 p-3 text-sm text-red-800" style={{ borderRadius: 3 }}>{searchParams.error}</p>}

        <section className={`${box} mt-6`} style={{ borderRadius: 3 }}>
          <h2 className="font-semibold text-slate-900">Your accounts</h2>
          {((accs as any[]) || []).length === 0 ? <p className="mt-2 text-sm text-slate-600">Nothing connected yet.</p> : (
            <ul className="mt-3 divide-y divide-slate-100">
              {((accs as any[]) || []).map((a) => (
                <li key={a.id} className="flex items-center justify-between py-2 text-sm">
                  <span className="text-slate-900">{NETWORK_INFO[a.platform as keyof typeof NETWORK_INFO]?.label}: {a.name}{a.status !== 'active' && <span className="ml-2 font-semibold text-red-700">Needs reconnecting</span>}</span>
                  <DisconnectButton id={a.id} />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4"><ConnectButtons ready={((ready as string[]) || []) as any} /></div>
          <p className="mt-3 text-xs text-slate-500">Instagram needs a professional account linked to a Facebook Page. You choose which Pages to share when Facebook asks. You can disconnect at any time.</p>
        </section>

        <section className={`${box} mt-5`} style={{ borderRadius: 3 }}>
          <h2 className="font-semibold text-slate-900">How your posts did</h2>
          {sum.n === 0 ? <p className="mt-2 text-sm text-slate-600">Results appear here a few hours after a post goes out. They are private to your agency.</p> : (
            <>
              <p className="mt-2 text-sm text-slate-600">Across your last {sum.n} {sum.n === 1 ? 'post' : 'posts'}: reach {sum.reach}, likes {sum.likes}, comments {sum.comments}{sum.clicks ? `, clicks ${sum.clicks}` : ''}.</p>
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {rows.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                    <span className="text-slate-900">{r.property_id ? <Link href={`/dashboard/listings/${r.property_id}`} className="font-medium hover:underline">{r.properties?.title || 'Listing'}</Link> : 'Post'} · {NETWORK_INFO[r.social_accounts?.platform as keyof typeof NETWORK_INFO]?.label} · {r.status === 'posted' ? 'Posted' : r.status === 'scheduled' ? 'Scheduled' : r.status === 'failed' ? 'Failed' : r.status} {new Date(r.posted_at || r.scheduled_for).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                    <span className="text-slate-600">{r.status === 'posted' ? `Reach ${r.metrics?.reach ?? 0} · Likes ${r.metrics?.likes ?? 0} · Comments ${r.metrics?.comments ?? 0}` : r.status === 'failed' ? <span className="text-red-700">{r.error}</span> : ''}{r.external_url && <a href={r.external_url} target="_blank" rel="noopener noreferrer" className="ml-2 font-semibold text-teal-700 hover:underline">View</a>}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
