'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { GROUPS, ICONS } from '@/components/dashboard/sidebar';

const MAIN = ['/dashboard', '/dashboard/today', '/dashboard/listings', '/dashboard/map', '/dashboard/enquiries', '/dashboard/viewings', '/dashboard/offers', '/dashboard/applicants', '/dashboard/calendar', '/dashboard/tasks', '/dashboard/route', '/dashboard/rota'];
const SETTINGS_EXTRA = ['/dashboard/emails', '/dashboard/templates', '/dashboard/chat', '/dashboard/referrals', '/dashboard/sms'];
type Item = { href: string; label: string };

function Tile({ it, badge }: { it: Item; badge?: number }) {
  const ic = ICONS[it.href];
  const Icon = ic?.[0];
  return (
    <Link href={it.href} className="hv-cp-tile">
      <span className="hv-cp-ic" style={{ background: ic?.[1] || '#8E8E93' }}>{Icon && <Icon size={28} color="#fff" strokeWidth={1.9} />}{badge ? <b className="hv-cp-bdg">{badge > 99 ? '99+' : badge}</b> : null}</span>
      <span className="hv-cp-lb">{it.label}</span>
    </Link>
  );
}

/** Tile launcher for every tool and setting. Uses the same pages as the sidebar. */
export function ControlPanel({ agencyName, logoUrl, summary, badges }: { agencyName: string; logoUrl: string | null; summary: string; badges: Record<string, number> }) {
  const router = useRouter();
  const [tab, setTab] = useState<'tools' | 'settings'>('tools');
  const [q, setQ] = useState('');
  const { toolGroups, settingGroups, all } = useMemo(() => {
    const items = GROUPS.flatMap((g) => g.items).filter((i) => i.href !== '/dashboard/control');
    const by = new Map(items.map((i) => [i.href, i]));
    const pick = (hs: string[]) => hs.map((h) => by.get(h)).filter(Boolean) as Item[];
    const agency = GROUPS.find((g) => g.title === 'Agency')!.items.filter((i) => i.href !== '/dashboard/control');
    const agencyHrefs = new Set(agency.map((i) => i.href));
    const setHrefs = new Set<string>([...Array.from(agencyHrefs), ...SETTINGS_EXTRA]);
    const rest = (g: string) => (GROUPS.find((x) => x.title === g)?.items || []).filter((i) => !setHrefs.has(i.href) && !MAIN.includes(i.href));
    return {
      toolGroups: [{ title: 'Day to day', items: pick(MAIN) }, { title: 'More for day to day', items: rest('Day to day') }, { title: 'Winning instructions', items: rest('Winning instructions') }],
      settingGroups: [{ title: 'Agency', items: agency }, { title: 'Messages', items: pick(SETTINGS_EXTRA) }],
      all: items,
    };
  }, []);
  const t = q.trim().toLowerCase();
  const found = t ? all.filter((i) => i.label.toLowerCase().includes(t)) : [];
  const groups = tab === 'tools' ? toolGroups : settingGroups;
  const initials = agencyName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'A';
  return (
    <div className="hv-cp-bg">
      <div className="hv-cp-win">
        <div className="hv-cp-bar">
          <span className="hv-cp-ttl">Control panel</span>
          <div className="hv-cp-search"><Search size={15} /><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) router.push(found[0].href); if (e.key === 'Escape') setQ(''); }} placeholder={`Search all ${all.length} tools`} aria-label="Search tools" /></div>
        </div>
        <div className="hv-cp-hdr">
          {logoUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={logoUrl} alt="" className="hv-cp-av" style={{ objectFit: 'contain', background: '#fff' }} /> : <span className="hv-cp-av">{initials}</span>}
          <div><div className="hv-cp-name">{agencyName}</div><div className="hv-muted" style={{ marginTop: 2 }}>{summary}</div></div>
          <div className="hv-cp-short"><Tile it={{ href: '/dashboard/subscription', label: 'Subscription' }} /><Tile it={{ href: '/dashboard/team', label: 'Team' }} /></div>
        </div>
        {t ? (
          <div className="hv-cp-grp"><div className="hv-cp-gt">{found.length} result{found.length === 1 ? '' : 's'}</div><div className="hv-cp-row">{found.map((i) => <Tile key={i.href} it={i} badge={badges[i.href]} />)}</div>{found.length === 0 && <p className="hv-muted">Nothing matches. Try a shorter word.</p>}</div>
        ) : (<>
          <div className="hv-tabs" style={{ margin: '16px 28px 0', width: 'fit-content' }} role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'tools'} onClick={() => setTab('tools')} className={tab === 'tools' ? 'hv-tab-on' : ''}>Tools</button>
            <button type="button" role="tab" aria-selected={tab === 'settings'} onClick={() => setTab('settings')} className={tab === 'settings' ? 'hv-tab-on' : ''}>Settings</button>
          </div>
          {groups.map((g) => g.items.length > 0 && <div key={g.title} className="hv-cp-grp"><div className="hv-cp-gt">{g.title}</div><div className="hv-cp-row">{g.items.map((i) => <Tile key={i.href} it={i} badge={badges[i.href]} />)}</div></div>)}
        </>)}
      </div>
    </div>
  );
}
