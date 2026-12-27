export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { EnquiryRows, type EnquiryRow } from '@/components/property/enquiry-rows';

export default async function EnquiriesPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const { data: enq } = await supabase.from('enquiries').select('id,property_id,name,email,phone,message,kind,status,created_at,responded_at,agent_note,assigned_to,buyer_position,mortgage_status,move_timeframe,agent_profiles:profile_id(full_name)').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(200);
  const ids = Array.from(new Set((enq || []).map((e: any) => e.property_id).filter(Boolean)));
  const { data: ps } = ids.length ? await supabase.from('properties').select('id,address_line_1,town,postcode').in('id', ids) : { data: [] as any[] };
  const label = new Map((ps || []).map((p: any) => [p.id, [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ')]));
  const rows: EnquiryRow[] = (enq || []).map((e: any) => ({ ...e, propertyLabel: label.get(e.property_id) || 'a listing', contactName: e.agent_profiles?.full_name ?? null }));

  const { data: tm } = await supabase.from('agent_profiles').select('id, full_name, user_id').eq('agency_id', au.agent_id).order('full_name').limit(100);
  const team = ((tm as any[]) || []).map((t) => ({ id: t.id as string, name: t.full_name as string }));
  const myProfileId = ((tm as any[]) || []).find((t) => t.user_id === user.id)?.id ?? null;
  const { data: ag } = await supabase.from('agents').select('name').eq('id', au.agent_id).maybeSingle();
  const { data: st } = await supabase.rpc('agent_response_stats', { p_agent: au.agent_id });
  const s = Array.isArray(st) ? st[0] : st;
  const open = rows.filter((r) => !r.responded_at).length;

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Enquiries</h1>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-[3px] border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Awaiting a reply</p><p className="text-2xl font-bold text-slate-900">{open}</p></div>
          <div className="rounded-[3px] border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Replied</p><p className="text-2xl font-bold text-slate-900">{s?.replied ?? 0}</p></div>
          <div className="rounded-[3px] border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Typical reply time</p><p className="text-2xl font-bold text-slate-900">{s?.median_hours != null ? `${s.median_hours} h` : '—'}</p></div>
        </div>
        <p className="mb-5 mt-3 text-xs text-slate-500">Once you have replied to 3 enquiries, buyers see a &ldquo;typically replies in…&rdquo; note on your listings. Replying from here or marking an enquiry as replied is what records it.</p>
        <EnquiryRows rows={rows} agencyId={au.agent_id} agencyName={ag?.name || ''} team={team} myProfileId={myProfileId} />
      </main>
    </div>
  );
}
