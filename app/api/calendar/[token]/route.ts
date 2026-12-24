export const runtime = 'edge';
import { createPublicClient } from '@/lib/supabase/public';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const utc = (d: string) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
// Fold long lines at 73 characters as the calendar format requires.
const fold = (l: string) => (l.length <= 73 ? l : (l.match(/.{1,73}/g) || []).join('\r\n '));

export async function GET(_req: Request, { params }: { params: { token: string } }) {
  const token = params.token.replace(/\.ics$/i, '');
  if (!/^[a-f0-9]{32,128}$/i.test(token)) return new Response('Not found', { status: 404 });
  const { data, error } = await createPublicClient().rpc('agent_calendar_feed', { p_token: token });
  if (error) return new Response('Calendar unavailable', { status: 503 });
  if (!data || !data.length) {
    // Unknown token and empty diary look the same on purpose.
    return new Response(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Homeverb//Agent calendar//EN', 'END:VCALENDAR', ''].join('\r\n'), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'private, max-age=300' } });
  }
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Homeverb//Agent calendar//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Homeverb diary', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H'];
  const stamp = utc(new Date().toISOString());
  for (const r of data as any[]) {
    lines.push('BEGIN:VEVENT', `UID:${r.uid}@homeverb.co.uk`, `DTSTAMP:${stamp}`, `DTSTART:${utc(r.starts_at)}`, `DTEND:${utc(r.ends_at || r.starts_at)}`, `SUMMARY:${esc(r.title || 'Homeverb')}`);
    if (r.location) lines.push(`LOCATION:${esc(r.location)}`);
    if (r.details) lines.push(`DESCRIPTION:${esc(r.details)}`);
    if (r.status === 'requested') lines.push('STATUS:TENTATIVE');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return new Response(lines.map(fold).join('\r\n') + '\r\n', { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'private, max-age=300', 'x-robots-tag': 'noindex' } });
}
