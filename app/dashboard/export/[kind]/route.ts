export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Spreadsheet-safe cell: quotes doubled, and a leading = + - @ is defused so a spreadsheet never runs it as a formula. */
const cell = (v: unknown) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
const addr = (p: any) => (p ? [p.title, p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ') : '');
const day = (iso?: string | null) => (iso ? new Date(iso).toISOString().slice(0, 16).replace('T', ' ') : '');

export async function GET(_req: Request, { params }: { params: { kind: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response('Sign in first', { status: 401 });
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) return new Response('No agency', { status: 403 });
  const ag = au.agent_id;
  const prop = 'properties(title, address_line_1, town, postcode)';
  let head: string[] = [], rows: unknown[][] = [];

  if (params.kind === 'enquiries') {
    const { data } = await supabase.from('enquiries').select(`created_at, name, email, phone, kind, status, message, responded_at, ${prop}`).eq('agency_id', ag).order('created_at', { ascending: false }).limit(10000);
    head = ['Received', 'Name', 'Email', 'Phone', 'Type', 'Status', 'Message', 'Replied', 'Property'];
    rows = ((data as any[]) || []).map((r) => [day(r.created_at), r.name, r.email, r.phone, r.kind, r.status, r.message, day(r.responded_at), addr(r.properties)]);
  } else if (params.kind === 'applicants') {
    const { data } = await supabase.from('applicants').select('name, kind, email, phone, min_price, max_price, min_beds, areas, status, notes, last_contacted_at, created_at').eq('agency_id', ag).order('created_at', { ascending: false }).limit(10000);
    head = ['Name', 'Looking to', 'Email', 'Phone', 'Min price', 'Max price', 'Min beds', 'Areas', 'Status', 'Notes', 'Last contacted', 'Added'];
    rows = ((data as any[]) || []).map((r) => [r.name, r.kind, r.email, r.phone, r.min_price, r.max_price, r.min_beds, Array.isArray(r.areas) ? r.areas.join('; ') : r.areas, r.status, r.notes, day(r.last_contacted_at), day(r.created_at)]);
  } else if (params.kind === 'contacts') {
    const { data } = await supabase.from('agent_contacts').select('kind, name, email, phone, notes, created_at').eq('agency_id', ag).order('created_at', { ascending: false }).limit(10000);
    head = ['Type', 'Name', 'Email', 'Phone', 'Notes', 'Added'];
    rows = ((data as any[]) || []).map((r) => [r.kind, r.name, r.email, r.phone, r.notes, day(r.created_at)]);
  } else if (params.kind === 'viewings') {
    const { data } = await supabase.from('viewings').select(`starts_at, status, visitor_name, visitor_email, visitor_phone, notes, ${prop}`).eq('agency_id', ag).order('starts_at', { ascending: false }).limit(10000);
    head = ['Starts', 'Status', 'Visitor', 'Email', 'Phone', 'Notes', 'Property'];
    rows = ((data as any[]) || []).map((r) => [day(r.starts_at), r.status, r.visitor_name, r.visitor_email, r.visitor_phone, r.notes, addr(r.properties)]);
  } else if (params.kind === 'offers') {
    const { data } = await supabase.from('offers').select(`created_at, name, email, phone, amount, status, conditions, agent_note, ${prop}`).eq('agency_id', ag).order('created_at', { ascending: false }).limit(10000);
    head = ['Received', 'Name', 'Email', 'Phone', 'Amount', 'Status', 'Conditions', 'Your note', 'Property'];
    rows = ((data as any[]) || []).map((r) => [day(r.created_at), r.name, r.email, r.phone, r.amount, r.status, r.conditions, r.agent_note, addr(r.properties)]);
  } else return new Response('Unknown export', { status: 404 });

  const csv = '\uFEFF' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="homeverb-${params.kind}-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' } });
}
