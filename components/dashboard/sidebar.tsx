'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { HomeverbLogo } from '@/components/brand/logo';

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
    { href: '/dashboard/vendors', label: 'Sellers and landlords' },
    { href: '/dashboard/area-pack', label: 'Area pack' },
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
  const active = (h: string) => (h === '/dashboard' ? path === '/dashboard' : path.startsWith(h));

  const nav = (
    <div className="flex h-full flex-col bg-[#0f2b2d] text-sm">
      <Link href="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 pb-4 pt-5">
        <HomeverbLogo tone="light" height={26} />
        <span className="rounded-[3px] bg-[#1b3336] px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">AGENTS</span>
      </Link>
      <Link href="/dashboard" onClick={() => setOpen(false)} className="mb-2 flex items-center gap-3 px-4 py-3">
        {logoUrl
          ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={logoUrl} alt="" className="h-10 w-10 shrink-0 rounded-[3px] bg-white object-contain p-0.5" />
          : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] bg-[#1e4144] text-sm font-semibold text-white">{initials(agencyName)}</span>}
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold leading-tight text-white">{agencyName}</span>
          <span className="mt-0.5 block truncate text-xs text-[#8fb0b2]">{branch || 'on Homeverb'}</span>
        </span>
      </Link>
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
                  <span>{label}</span>
                  {n > 0 && <span className="rounded-[3px] bg-amber-400 px-1.5 text-[11px] font-bold text-amber-950">{n}</span>}
                </Link>
              );
            })}
          </div>
        ))}
        <Link href="/estate-agents" className="block px-2 py-1.5 text-xs text-[#8fb0b2] hover:text-white">See the public agent directory</Link>
      </nav>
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
