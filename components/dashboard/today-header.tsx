import Link from 'next/link';

type NV = { day: string; time: string; who: string; where: string } | null;

/** Shown only in the New look (hidden by CSS otherwise). Re-presents numbers the Overview already has; adds no queries and removes nothing. */
export function TodayHeader({ agencyName, waiting, answered7, total7, oldestHours, nv, offers, valuations, tasks, viewingRequests, needs, waitingList, timeline, spark = [] }: {
  agencyName: string; waiting: number; answered7: number; total7: number; oldestHours: number | null; nv: NV; offers: number; valuations: number; tasks: number; viewingRequests: number;
  needs: { n: number; text: string; href: string }[]; waitingList: { id: string; name: string; where: string; hours: number }[]; timeline: { id: string; time: string; day: string; title: string; who: string }[]; spark?: number[];
}) {
  const hour = Number(new Date().toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Europe/London' }));
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
  const pct = total7 > 0 ? answered7 / total7 : 1;
  const C = 2 * Math.PI * 34;
  return (
    <div className="hv-today">
      <div className="hv-tabs" role="group" aria-label="Views"><span className="hv-tab-on">Today</span><Link href="/dashboard/today">Full day sheet</Link><Link href="/dashboard/calendar">Calendar</Link></div>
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
          {spark.length > 1 && spark.some((n) => n > 0) && (() => {
            const max = Math.max(...spark, 1); const W = 240; const H = 34;
            const pts = spark.map((n, i) => `${(i / (spark.length - 1)) * W},${H - 3 - (n / max) * (H - 6)}`).join(' ');
            return (<div className="hv-spark"><svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true"><polyline points={pts} fill="none" stroke="#FF9500" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg><small>Enquiries a day, last {spark.length} days</small></div>);
          })()}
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
      <div className="hv-two">
        <section className="hv-widget hv-card-list" aria-label="Needs you">
          <h2 className="hv-card-title">Needs you</h2>
          {waitingList.length === 0 && needs.every((x) => x.n === 0) && <p className="hv-muted">Nothing waiting. Every enquiry has had a reply.</p>}
          <ul>
            {waitingList.map((e) => (
              <li key={e.id}><Link href="/dashboard/enquiries" className="hv-need">
                <span className={`hv-circle ${e.hours >= 24 ? 'hv-circle-red' : ''}`} />
                <span className="hv-need-text"><b>Reply to {e.name}</b><small>{e.where} · waiting {e.hours} h{e.hours >= 24 ? ' · overdue' : ''}</small></span>
                <span className="hv-need-act">Reply</span>
              </Link></li>
            ))}
            {needs.filter((x) => x.n > 0).map((x) => (
              <li key={x.href}><Link href={x.href} className="hv-need">
                <span className="hv-circle" />
                <span className="hv-need-text"><b>{x.n} {x.text}</b></span>
                <span className="hv-need-act">Open</span>
              </Link></li>
            ))}
          </ul>
        </section>
        <section className="hv-widget hv-card-list" aria-label="Coming up">
          <h2 className="hv-card-title">Coming up</h2>
          {timeline.length === 0 ? <p className="hv-muted">No viewings booked. <Link href="/dashboard/viewings" className="hv-link">Book one</Link></p> : (
            <ul className="hv-tl">
              {timeline.map((v) => (
                <li key={v.id}><span className="hv-tl-time">{v.day === 'Today' ? v.time : `${v.day} ${v.time}`}</span><Link href="/dashboard/viewings" className="hv-tl-chip"><b>{v.title}</b><small>{v.who}</small></Link></li>
              ))}
            </ul>
          )}
          <Link href="/dashboard/calendar" className="hv-link hv-tl-more">Open the calendar</Link>
        </section>
      </div>
    </div>
  );
}
