export const runtime = 'edge';
import { createPublicClient } from '@/lib/supabase/public';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const utc = (d: string) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
// Repeating events are written in London time so they keep the same clock time across the clock changes.
const londonLocal = (iso: string) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}${p.month}${p.day}T${p.hour}${p.minute}${p.second}`;
};
const VTIMEZONE = ['BEGIN:VTIMEZONE', 'TZID:Europe/London', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0000', 'TZOFFSETTO:+0100', 'TZNAME:BST', 'DTSTART:19700329T010000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0000', 'TZNAME:GMT', 'DTSTART:19701025T020000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE'];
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
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Homeverb//Agent calendar//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Homeverb diary', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', ...VTIMEZONE];
  const stamp = utc(new Date().toISOString());
  for (const r of data as any[]) {
    lines.push('BEGIN:VEVENT', `UID:${r.uid}@homeverb.co.uk`, `DTSTAMP:${stamp}`, ...(r.rrule ? [`DTSTART;TZID=Europe/London:${londonLocal(r.starts_at)}`, `DTEND;TZID=Europe/London:${londonLocal(r.ends_at || r.starts_at)}`] : [`DTSTART:${utc(r.starts_at)}`, `DTEND:${utc(r.ends_at || r.starts_at)}`]), `SUMMARY:${esc(r.title || 'Homeverb')}`);
    if (r.location) lines.push(`LOCATION:${esc(r.location)}`);
    if (r.details) lines.push(`DESCRIPTION:${esc(r.details)}`);
    if (r.status === 'requested') lines.push('STATUS:TENTATIVE');
    if (r.rrule) lines.push(`RRULE:${r.rrule}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return new Response(lines.map(fold).join('\r\n') + '\r\n', { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'private, max-age=300', 'x-robots-tag': 'noindex' } });
}
