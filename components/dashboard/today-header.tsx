import Link from 'next/link';

type NV = { day: string; time: string; who: string; where: string } | null;

/** Shown only in the New look (hidden by CSS otherwise). Re-presents numbers the Overview already has; adds no queries and removes nothing. */
export function TodayHeader({ agencyName, waiting, answered7, total7, oldestHours, nv, offers, valuations, tasks, viewingRequests }: {
  agencyName: string; waiting: number; answered7: number; total7: number; oldestHours: number | null; nv: NV; offers: number; valuations: number; tasks: number; viewingRequests: number;
}) {
  const hour = Number(new Date().toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Europe/London' }));
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
  const pct = total7 > 0 ? answered7 / total7 : 1;
  const C = 2 * Math.PI * 34;
  return (
    <div className="hv-today">
      <h1 className="hv-today-title">{greet}</h1>
      <p className="hv-today-sub">{date}{agencyName ? ` · ${agencyName}` : ''}</p>
      <div className="hv-widgets">
        <div className="hv-widget">
          <p className="hv-eyebrow"><i style={{ background: '#AF52DE' }} />{nv ? `Next viewing · ${nv.day} ${nv.time}` : 'Next viewing'}</p>
          {nv ? (<><p className="hv-big-text">{nv.where || 'Viewing'}</p><p className="hv-muted">{nv.who}</p></>) : (<><p className="hv-big-text">None booked</p><p className="hv-muted">Your diary is clear.</p></>)}
          <div className="hv-widget-actions">
            <Link href="/dashboard/viewings" className="hv-pill hv-pill-blue">{nv ? 'Open viewings' : 'Book one'}</Link>
            {viewingRequests > 0 && <Link href="/dashboard/viewings" className="hv-pill">{viewingRequests} to confirm</Link>}
          </div>
        </div>
        <div className="hv-widget">
          <p className="hv-eyebrow"><i style={{ background: '#FF9500' }} />Enquiries</p>
          <p className="hv-big-num">{waiting}</p>
          <p className="hv-muted">{waiting === 1 ? 'waiting for a reply' : 'waiting for a reply'}{oldestHours != null && waiting > 0 ? ` · oldest ${oldestHours} h` : ''}</p>
          <div className="hv-ring-row">
            <svg width="76" height="76" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="none" stroke="rgba(120,120,128,0.16)" strokeWidth="9" /><circle cx="40" cy="40" r="34" fill="none" stroke="#FF9500" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${C * pct} ${C}`} transform="rotate(-90 40 40)" /></svg>
            <p className="hv-muted"><b>{answered7} of {total7}</b><br />answered this week</p>
          </div>
        </div>
        <div className="hv-widget">
          <p className="hv-eyebrow"><i style={{ background: '#FF2D55' }} />Offers and more</p>
          <p className="hv-big-num">{offers}</p>
          <p className="hv-muted">new {offers === 1 ? 'offer' : 'offers'} to respond to</p>
          <ul className="hv-mini">
            <li><Link href="/dashboard/valuations">{valuations} new valuation {valuations === 1 ? 'request' : 'requests'}</Link></li>
            <li><Link href="/dashboard/tasks">{tasks} {tasks === 1 ? 'task' : 'tasks'} due or overdue</Link></li>
          </ul>
        </div>
      </div>
    </div>
  );
}
