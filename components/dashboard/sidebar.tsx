'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { HomeverbLogo } from '@/components/brand/logo';
import { Home, Sun, CalendarDays, CheckSquare, Users, UserSearch, MessageSquare, MessagesSquare, Clock, DoorOpen, Star, GitBranch, KeyRound, Wrench, Briefcase, Map as MapIcon, MapPinned, Landmark, LayoutGrid, BarChart3, Mail, Handshake, Building2, ClipboardCheck, Layers, MoonStar, History, Route, CalendarClock, GraduationCap, TrendingUp, Calculator, ThumbsUp, Award, Megaphone, Reply, Sparkles, UserCircle, UsersRound, Gauge, ShieldCheck, Smartphone, Rss, CreditCard, Download, HelpCircle, type LucideIcon } from 'lucide-react';

const MAIN = ['/dashboard', '/dashboard/today', '/dashboard/listings', '/dashboard/map', '/dashboard/enquiries', '/dashboard/viewings', '/dashboard/offers', '/dashboard/applicants', '/dashboard/calendar', '/dashboard/tasks'];
const AGENCY_PINNED = ['/dashboard/control', '/dashboard/feeds', '/dashboard/team', '/dashboard/subscription'];

// Icon tile per page, shown in the New look only (hidden in the classic look by CSS).
export const ICONS: Record<string, [LucideIcon, string]> = {
  '/dashboard': [Home, '#007AFF'], '/dashboard/today': [Sun, '#FF9500'], '/dashboard/calendar': [CalendarDays, '#FF3B30'], '/dashboard/tasks': [CheckSquare, '#34C759'],
  '/dashboard/contacts': [Users, '#8E8E93'], '/dashboard/applicants': [UserSearch, '#5AC8FA'], '/dashboard/enquiries': [MessageSquare, '#FF9500'], '/dashboard/chat': [MessagesSquare, '#34C759'],
  '/dashboard/viewings': [Clock, '#AF52DE'], '/dashboard/open-house': [DoorOpen, '#FF2D55'], '/dashboard/offers': [Star, '#FF2D55'], '/dashboard/progression': [GitBranch, '#5856D6'],
  '/dashboard/lettings': [KeyRound, '#FF9500'], '/dashboard/maintenance': [Wrench, '#8E8E93'], '/dashboard/tradespeople': [Wrench, '#FF9500'], '/dashboard/trade-jobs': [Briefcase, '#34C759'], '/dashboard/repairs': [Wrench, '#FF3B30'], '/dashboard/vendors': [Briefcase, '#A2845E'], '/dashboard/area-pack': [MapIcon, '#34C759'], '/dashboard/map': [MapPinned, '#007AFF'], '/dashboard/sold-prices': [Landmark, '#FF9500'],
  '/dashboard/branch-board': [BarChart3, '#5AC8FA'], '/dashboard/emails': [Mail, '#007AFF'], '/dashboard/referrals': [Handshake, '#30B0C7'], '/dashboard/listings': [Building2, '#34C759'],
  '/dashboard/listing-checks': [ClipboardCheck, '#FF9500'], '/dashboard/bulk': [Layers, '#5856D6'], '/dashboard/quiet': [MoonStar, '#8E8E93'], '/dashboard/past-clients': [History, '#A2845E'],
  '/dashboard/route': [Route, '#007AFF'], '/dashboard/rota': [CalendarClock, '#AF52DE'], '/dashboard/student': [GraduationCap, '#5856D6'], '/dashboard/demand': [TrendingUp, '#FF3B30'],
  '/dashboard/valuations': [Calculator, '#34C759'], '/dashboard/feedback': [ThumbsUp, '#FF9500'], '/dashboard/reviews': [Award, '#FFCC00'], '/dashboard/leads': [Megaphone, '#FF2D55'],
  '/dashboard/templates': [Reply, '#5AC8FA'], '/dashboard/marketing': [Sparkles, '#AF52DE'], '/dashboard/profile': [UserCircle, '#8E8E93'], '/dashboard/team': [UsersRound, '#5856D6'],
  '/dashboard/load': [Gauge, '#FF9500'], '/dashboard/compliance': [ShieldCheck, '#34C759'], '/dashboard/sms': [Smartphone, '#34C759'], '/dashboard/feeds': [Rss, '#8E8E93'],
  '/dashboard/subscription': [CreditCard, '#1D1D1F'], '/dashboard/export': [Download, '#007AFF'], '/dashboard/control': [LayoutGrid, '#5856D6'], '/dashboard/questions': [HelpCircle, '#5AC8FA'],
};

export const GROUPS: { title: string; items: { href: string; label: string }[] }[] = [
  { title: 'Day to day', items: [
    { href: '/dashboard', label: 'Overview' },
    { href: '/dashboard/today', label: 'Today' },
    { href: '/dashboard/calendar', label: 'Calendar' },
    { href: '/dashboard/tasks', label: 'Tasks' },
    { href: '/dashboard/contacts', label: 'Contacts' },
    { href: '/dashboard/applicants', label: 'Applicants' },
    { href: '/dashboard/enquiries', label: 'Enquiries' },
    { href: '/dashboard/chat', label: 'Live chat' },
    { href: '/dashboard/viewings', label: 'Viewings' },
    { href: '/dashboard/open-house', label: 'Open houses' },
    { href: '/dashboard/offers', label: 'Offers' },
    { href: '/dashboard/progression', label: 'Sales progression' },
    { href: '/dashboard/lettings', label: 'Lettings dates' },
    { href: '/dashboard/maintenance', label: 'Maintenance jobs' },
    { href: '/dashboard/tradespeople', label: 'Tradespeople' },
    { href: '/dashboard/trade-jobs', label: 'Jobs for tradespeople' },
    { href: '/dashboard/repairs', label: 'Tenant repair reports' },
    { href: '/dashboard/vendors', label: 'Sellers and landlords' },
    { href: '/dashboard/area-pack', label: 'Area pack' },
    { href: '/dashboard/map', label: 'Patch map' },
    { href: '/dashboard/sold-prices', label: 'Sold prices' },
    { href: '/dashboard/branch-board', label: 'Branch comparison' },
    { href: '/dashboard/emails', label: 'Emails' },
    { href: '/dashboard/referrals', label: 'Broker referrals' },
    { href: '/dashboard/listings', label: 'Listings' },
    { href: '/dashboard/listing-checks', label: 'Listing checks' },
    { href: '/dashboard/bulk', label: 'Bulk edit' },
    { href: '/dashboard/quiet', label: 'Quiet listings' },
    { href: '/dashboard/past-clients', label: 'Past clients' },
    { href: '/dashboard/route', label: 'Day route' },
    { href: '/dashboard/rota', label: 'Viewing rota' },
    { href: '/dashboard/student', label: 'Student lets' },
  ] },
  { title: 'Winning instructions', items: [
    { href: '/dashboard/demand', label: 'Buyer demand' },
    { href: '/dashboard/valuations', label: 'Valuations' },
    { href: '/dashboard/feedback', label: 'Viewing feedback' },
    { href: '/dashboard/reviews', label: 'Reviews' },
    { href: '/dashboard/leads', label: 'Where enquiries come from' },
    { href: '/dashboard/templates', label: 'Reply templates' },
    { href: '/dashboard/marketing', label: 'Marketing' },
  ] },
  { title: 'Agency', items: [
    { href: '/dashboard/control', label: 'Control panel' },
    { href: '/dashboard/profile', label: 'Agency profile' },
    { href: '/dashboard/team', label: 'Team' },
    { href: '/dashboard/load', label: 'Team workload' },
    { href: '/dashboard/compliance', label: 'ID and AML checklist' },
    { href: '/dashboard/sms', label: 'SMS credits' },
    { href: '/dashboard/feeds', label: 'Property feed' },
    { href: '/dashboard/subscription', label: 'Subscription' },
    { href: '/dashboard/export', label: 'Export your data' },
    { href: '/dashboard/questions', label: 'Your questions' },
  ] },
];

const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'A';

export function DashboardSidebar({ agencyName, branch, logoUrl, badges }: { agencyName: string; branch?: string | null; logoUrl?: string | null; badges?: Record<string, number> }) {
  const path = usePathname() || '';
  const [open, setOpen] = useState(false);
  const [look, setLook] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    try { setCollapsed(localStorage.getItem('hv_agent_side') === 'collapsed'); } catch {}
  }, []);
  useEffect(() => {
    if (collapsed) document.documentElement.setAttribute('data-agent-side', 'collapsed');
    else document.documentElement.removeAttribute('data-agent-side');
    return () => document.documentElement.removeAttribute('data-agent-side');
  }, [collapsed]);
  const flipSide = () => setCollapsed((c) => { const v = !c; try { localStorage.setItem('hv_agent_side', v ? 'collapsed' : 'open'); } catch {} return v; });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const read = () => { try { setLook(localStorage.getItem('hv_agent_look') === 'new'); } catch { setLook(false); } };
    read();
    window.addEventListener('hv-agent-look', read);
    return () => window.removeEventListener('hv-agent-look', read);
  }, []);
  const active = (h: string) => (h === '/dashboard' ? path === '/dashboard' : path.startsWith(h));

  const nav = (
    <div className="flex h-full flex-col bg-[#0f2b2d] text-sm">
      <div className="hv-top flex items-center pr-3">
        <Link href="/dashboard" onClick={() => setOpen(false)} className="hv-brand-extra flex items-center gap-2 px-4 pb-4 pt-5">
          <HomeverbLogo tone="light" height={26} />
          <span className="hv-brand-extra rounded-[3px] bg-[#1b3336] px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">AGENTS</span>
        </Link>
        <button type="button" onClick={flipSide} className="hv-collapse-btn hidden lg:inline-flex" aria-label={collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'} aria-pressed={collapsed} title={collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'}>
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>
      <Link href="/dashboard" onClick={() => setOpen(false)} className="mb-2 flex items-center gap-3 px-4 py-3">
        {logoUrl
          ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={logoUrl} alt="" className="h-10 w-10 shrink-0 rounded-[3px] bg-white object-contain p-0.5" />
          : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] bg-[#1e4144] text-sm font-semibold text-white">{initials(agencyName)}</span>}
        <span className="hv-brand-extra min-w-0">
          <span className="block truncate text-[15px] font-semibold leading-tight text-white">{agencyName}</span>
          <span className="mt-0.5 block truncate text-xs text-[#8fb0b2]">{branch || 'on Homeverb'}</span>
        </span>
      </Link>
      {look ? (
        <nav className="hv-nav2 flex-1 overflow-y-auto px-3 py-2">
          {(() => {
            const all = GROUPS.flatMap((g) => g.items);
            const byHref = new Map(all.map((i) => [i.href, i]));
            const pick = (hs: string[]) => hs.map((h) => byHref.get(h)).filter(Boolean) as { href: string; label: string }[];
            const main = pick(MAIN);
            const agency = pick(AGENCY_PINNED);
            const shown = new Set([...MAIN, ...AGENCY_PINNED]);
            const rest = GROUPS.map((g) => ({ title: g.title === 'Day to day' ? 'More for day to day' : g.title === 'Agency' ? 'More for your agency' : g.title, items: g.items.filter((i) => !shown.has(i.href)) })).filter((g) => g.items.length);
            const row = ({ href, label }: { href: string; label: string }) => {
              const on = active(href);
              const n = badges?.[href] || 0;
              return (
                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={on ? 'page' : undefined} title={label} className="hv-row">
                  <span className="flex items-center gap-3">
                    {ICONS[href] && (() => { const [I, c] = ICONS[href]; return <span className="hv-ico" style={{ background: c }} aria-hidden="true"><I size={15} strokeWidth={2.2} color="#fff" /></span>; })()}
                    <span className="hv-lbl">{label}</span>
                  </span>
                  {n > 0 && <span className="hv-count">{n}</span>}
                </Link>
              );
            };
            return (
              <>
                <div>{main.map(row)}</div>
                <p className="hv-sec">Agency</p>
                <div>{agency.map(row)}</div>
                <p className="hv-sec">Everything else</p>
                {rest.map((g) => {
                  const hasActive = g.items.some((i) => active(i.href));
                  const isOpen = openGroups[g.title] ?? hasActive;
                  const total = g.items.reduce((a, i) => a + (badges?.[i.href] || 0), 0);
                  return (
                    <div key={g.title} className="hv-grp">
                      <button type="button" aria-expanded={isOpen} onClick={() => setOpenGroups((o) => ({ ...o, [g.title]: !isOpen }))} className="hv-grp-head">
                        <ChevronRight size={14} className={`hv-chev ${isOpen ? 'hv-chev-open' : ''}`} />
                        <span>{g.title}</span>
                        <span className="hv-grp-n">{g.items.length}</span>
                        {!isOpen && total > 0 && <span className="hv-count">{total}</span>}
                      </button>
                      {isOpen && <div className="hv-grp-body">{g.items.map(row)}</div>}
                    </div>
                  );
                })}
                <Link href="/estate-agents" className="hv-dir">See the public agent directory</Link>
              </>
            );
          })()}
        </nav>
      ) : (
      <nav className="flex-1 overflow-y-auto px-2.5 py-3">
        {GROUPS.map((g) => (
          <div key={g.title} className="mb-3">
            <p className="px-2 pb-1 pt-2 text-[11px] font-semibold tracking-wide text-[#6f9295]">{g.title.toUpperCase()}</p>
            {g.items.map(({ href, label }) => {
              const on = active(href);
              const n = badges?.[href] || 0;
              return (
                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={on ? 'page' : undefined}
                  className={`flex items-center justify-between rounded-[3px] px-2 py-1.5 font-medium ${on ? 'bg-[#1e4144] text-white' : 'text-[#c4d8d9] hover:bg-[#173638] hover:text-white'}`}>
                  <span className="flex items-center gap-2.5">
                    {ICONS[href] && (() => { const [I, c] = ICONS[href]; return <span className="hv-ico" style={{ background: c }} aria-hidden="true"><I size={13} strokeWidth={2.2} color="#fff" /></span>; })()}
                    <span>{label}</span>
                  </span>
                  {n > 0 && <span className="rounded-[3px] bg-amber-400 px-1.5 text-[11px] font-bold text-amber-950">{n}</span>}
                </Link>
              );
            })}
          </div>
        ))}
        <Link href="/estate-agents" className="block px-2 py-1.5 text-xs text-[#8fb0b2] hover:text-white">See the public agent directory</Link>
      </nav>
      )}
    </div>
  );

  return (
    <>
      <aside className="hv-sidebar fixed inset-y-0 left-0 z-40 hidden w-60 lg:block">{nav}</aside>
      <button type="button" onClick={() => setOpen(true)} className="ag-btn fixed bottom-4 left-4 z-40 px-4 py-3 text-sm shadow-lg lg:hidden">Menu</button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72">
            <button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-3 z-10 text-sm text-[#c4d8d9] underline">Close</button>
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}
