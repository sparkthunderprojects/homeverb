import { createSupabaseServerClient } from '@/lib/supabase/server';

/** "Typically replies in about X hours", measured from the agent's real enquiry replies. Needs at least 3. */
export async function ResponseBadge({ agentId }: { agentId: string | null | undefined }) {
  if (!agentId) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('agent_response_stats', { p_agent: agentId });
  const r = Array.isArray(data) ? data[0] : data;
  if (!r || r.replied < 3 || r.median_hours == null) return null;
  const h = Number(r.median_hours);
  const when = h < 1 ? 'under an hour' : h < 48 ? `about ${Math.round(h)} hour${Math.round(h) === 1 ? '' : 's'}` : `about ${Math.round(h / 24)} days`;
  return <p className="px-1 text-xs font-medium text-emerald-700">Typically replies in {when} (based on {r.replied} enquiries)</p>;
}
