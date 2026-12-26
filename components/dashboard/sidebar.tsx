'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const GROUPS: { title: string; items: { href: string; label: string }[] }[] = [
  { title: 'Day to day', items: [
    { href: '/dashboard', label: 'Overview' },
    { href: '/dashboard/today', label: 'Today' },
    { href: '/dashboard/calendar', label: 'Calendar' },
    { href: '/dashboard/tasks', label: 'Tasks' },
    { href: '/dashboard/contacts', label: 'Contacts' },
    { href: '/dashboard/enquiries', label: 'Enquiries' },
    { href: '/dashboard/viewings', label: 'Viewings' },
    { href: '/dashboard/offers', label: 'Offers' },
    { href: '/dashboard/progression', label: 'Sales progression' },
    { href: '/dashboard/lettings', label: 'Lettings dates' },
    { href: '/dashboard/referrals', label: 'Broker referrals' },
    { href: '/dashboard/listings', label: 'Listings' },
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
    { href: '/dashboard/profile', label: 'Agency profile' },
    { href: '/dashboard/team', label: 'Team' },
    { href: '/dashboard/load', label: 'Team workload' },
    { href: '/dashboard/compliance', label: 'ID and AML checklist' },
    { href: '/dashboard/sms', label: 'SMS credits' },
    { href: '/dashboard/feeds', label: 'Property feed' },
    { href: '/dashboard/questions', label: 'Your questions' },
  ] },
];

export function DashboardSidebar({ agencyName, branch, badges }: { agencyName: string; branch?: string | null; badges?: Record<string, number> }) {
  const path = usePathname() || '';
  const [open, setOpen] = useState(false);
  const active = (h: string) => (h === '/dashboard' ? path === '/dashboard' : path.startsWith(h));

  const nav = (
    <div className="flex h-full flex-col">
      <Link href="/dashboard" onClick={() => setOpen(false)} className="block border-b px-6 pb-5 pt-6 ag-rule">
        <span className="ag-display block text-xl font-semibold leading-tight text-slate-900">{agencyName}</span>
        <span className="mt-1 block text-xs text-slate-500">{branch || 'on Homeverb'}</span>
      </Link>
      <nav className="flex-1 overflow-y-auto py-5" aria-label="Agent workspace">
        {GROUPS.map((g) => (
          <div key={g.title} className="mb-6">
            <p className="px-6 pb-1 text-xs text-slate-400">{g.title}</p>
            {g.items.map(({ href, label }) => {
              const on = active(href);
              const n = badges?.[href] || 0;
              return (
                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={on ? 'page' : undefined}
                  className={`flex items-baseline justify-between border-l-2 py-1.5 pl-[22px] pr-6 text-[15px] ${on ? 'font-semibold text-slate-900' : 'text-slate-600 hover:text-slate-900'}`}
                  style={{ borderLeftColor: on ? 'var(--ag-action)' : 'transparent' }}>
                  <span>{label}</span>
                  {n > 0 && <span className="ag-alert text-sm font-semibold">{n}</span>}
                </Link>
              );
            })}
          </div>
        ))}
        <Link href="/estate-agents" className="block px-6 py-1.5 text-sm text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline">See the public agent directory</Link>
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hv-sidebar fixed inset-y-0 left-0 z-40 hidden w-60 border-r bg-slate-50 ag-rule lg:block">{nav}</aside>
      <button type="button" onClick={() => setOpen(true)} className="ag-btn fixed bottom-4 left-4 z-40 px-4 py-3 text-sm shadow-lg lg:hidden">Menu</button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="agent-scope absolute inset-y-0 left-0 w-72 border-r bg-slate-50 ag-rule" style={{ paddingLeft: 0 }}>
            <button type="button" onClick={() => setOpen(false)} className="absolute right-4 top-4 text-sm text-slate-500 underline">Close</button>
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}
