'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { LayoutDashboard, Building2, MessageSquare, CalendarCheck, Calculator, Megaphone, Users, Rss, ExternalLink, Menu, X } from 'lucide-react';

const GROUPS: { title: string; items: { href: string; label: string; icon: typeof Building2 }[] }[] = [
  { title: 'Workspace', items: [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/listings', label: 'Listings', icon: Building2 },
    { href: '/dashboard/enquiries', label: 'Enquiries', icon: MessageSquare },
    { href: '/dashboard/viewings', label: 'Viewings', icon: CalendarCheck },
  ] },
  { title: 'Grow', items: [
    { href: '/dashboard/valuations', label: 'Valuations', icon: Calculator },
    { href: '/dashboard/marketing', label: 'Marketing', icon: Megaphone },
    { href: '/dashboard/team', label: 'Team', icon: Users },
  ] },
  { title: 'Account', items: [
    { href: '/dashboard/feeds', label: 'Property feed', icon: Rss },
  ] },
];

export function DashboardSidebar({ agencyName, branch, badges }: { agencyName: string; branch?: string | null; badges?: Record<string, number> }) {
  const path = usePathname() || '';
  const [open, setOpen] = useState(false);
  const active = (h: string) => (h === '/dashboard' ? path === '/dashboard' : path.startsWith(h));
  const initials = agencyName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'H';

  const nav = (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-5">
        <Link href="/dashboard" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#124E50] font-serif text-sm font-semibold tracking-wide text-[#E9D8A6]">{initials}</span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-slate-900">{agencyName}</span>
            <span className="block truncate text-xs text-slate-500">{branch || 'Agent workspace'}</span>
          </span>
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Agent workspace">
        {GROUPS.map((g) => (
          <div key={g.title} className="mb-5">
            <p className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">{g.title}</p>
            {g.items.map(({ href, label, icon: Icon }) => {
              const on = active(href);
              const n = badges?.[href] || 0;
              return (
                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={on ? 'page' : undefined}
                  className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${on ? 'bg-[#124E50] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
                  <Icon className={`h-4 w-4 ${on ? 'text-[#E9D8A6]' : 'text-slate-400 group-hover:text-slate-600'}`} />
                  <span className="flex-1">{label}</span>
                  {n > 0 && <span className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold ${on ? 'bg-[#E9D8A6] text-[#124E50]' : 'bg-amber-100 text-amber-800'}`}>{n}</span>}
                </Link>
              );
            })}
          </div>
        ))}
        <Link href="/estate-agents" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900">
          <ExternalLink className="h-4 w-4 text-slate-400" /> Agent directory
        </Link>
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hv-sidebar fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white lg:block">{nav}</aside>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="fixed bottom-4 left-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#124E50] text-white shadow-lg lg:hidden"><Menu className="h-5 w-5" /></button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 rounded p-1 text-slate-500"><X className="h-5 w-5" /></button>
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}
