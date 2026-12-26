export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { Plus, ExternalLink } from 'lucide-react';

export default async function TeamPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: profiles }, { data: props }] = await Promise.all([
    supabase.from('agent_profiles').select('id, slug, full_name, job_title, photo_url, is_public, user_id, branches:branch_id(name)').eq('agency_id', au.agent_id).order('full_name'),
    supabase.from('properties').select('negotiator_id').eq('agency_id', au.agent_id).neq('status', 'withdrawn').not('negotiator_id', 'is', null),
  ]);
  const counts = new Map<string, number>();
  (props || []).forEach((p: any) => counts.set(p.negotiator_id, (counts.get(p.negotiator_id) || 0) + 1));
  const mine = (profiles || []).some((p: any) => p.user_id === user.id);

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Your team</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-600">Each person gets their own public page. Link them to listings so buyers see a real name and face, and so each agent can be found in search.</p>
          </div>
          <Link href="/dashboard/team/new" className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#124E50] px-3 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> Add team member</Link>
        </div>
        {!mine && <p className="mt-4 rounded-[3px] bg-teal-50 p-3 text-sm text-teal-800">You haven&apos;t made a profile for yourself yet. Add one and tick &ldquo;This is my own profile&rdquo;.</p>}
        {(profiles || []).length === 0 ? (
          <p className="mt-6 rounded-[3px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">No team profiles yet.</p>
        ) : (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {(profiles as any[]).map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-[3px] border border-slate-200 bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.photo_url ? <img src={p.photo_url} alt="" className="h-14 w-14 rounded-full object-cover" /> : <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-lg font-bold text-slate-400">{p.full_name.slice(0, 1)}</div>}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{p.full_name}{p.user_id === user.id && <span className="ml-1.5 text-xs font-medium text-teal-700">You</span>}</p>
                  <p className="truncate text-xs text-slate-500">{[p.job_title, p.branches?.name].filter(Boolean).join(' · ') || 'No title yet'}</p>
                  <p className="text-xs text-slate-500">{counts.get(p.id) || 0} listing{(counts.get(p.id) || 0) === 1 ? '' : 's'} · {p.is_public ? 'Public' : 'Hidden'}</p>
                </div>
                <div className="flex flex-col items-end gap-1 text-xs font-semibold">
                  <Link href={`/dashboard/team/${p.id}`} className="text-teal-700 hover:underline">Edit</Link>
                  {p.is_public && <Link href={`/agents/${p.slug}`} target="_blank" className="inline-flex items-center gap-0.5 text-slate-500 hover:underline">View <ExternalLink className="h-3 w-3" /></Link>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
