'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HomeverbLogo } from '@/components/brand/logo';
import { bumpPublicData } from '@/lib/revalidate';

export type AdminCounts = Record<string, number | string>;
type Item = { href: string; label: string; badge?: string };
const GROUPS: { title?: string; items: Item[] }[] = [
  { items: [{ href: '/admin', label: 'Overview' }, { href: '/admin/activity', label: 'Activity' }] },
  { title: 'Marketplace', items: [
    { href: '/admin/properties', label: 'Properties' }, { href: '/admin/feeds', label: 'Feeds' },
    { href: '/admin/agencies', label: 'Agencies', badge: 'agencies' }, { href: '/admin/brokers', label: 'Brokers', badge: 'brokers' },
    { href: '/admin/broker-plans', label: 'Broker plans' }, { href: '/admin/agent-subscriptions', label: 'Agent subscriptions' }, { href: '/admin/conveyancers', label: 'Conveyancers', badge: 'conveyancers' },
    { href: '/admin/schools', label: 'Schools', badge: 'schools' }, { href: '/admin/directory', label: 'Directory additions' },
  ] },
  { title: 'Content', items: [{ href: '/admin/places', label: 'Places', badge: 'places_ready' }, { href: '/admin/articles', label: 'Articles' }] },
  { title: 'Support and growth', items: [
    { href: '/admin/support', label: 'Support', badge: 'support' }, { href: '/admin/concierge', label: 'Concierge' },
    { href: '/admin/outreach', label: 'Outreach' }, { href: '/admin/sms', label: 'SMS' },
  ] },
  { title: 'System', items: [{ href: '/admin/users', label: 'Users' }, { href: '/admin/settings', label: 'Settings' }] },
];
const ALL = GROUPS.flatMap((g) => g.items);

export function AdminSidebar({ email, counts }: { email: string; counts: AdminCounts | null }) {
  const path = usePathname() || '';
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [done, setDone] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { setOpen(false); setQ(''); }, [path]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  const matches = useMemo(() => { const t = q.trim().toLowerCase(); return t ? ALL.filter((i) => i.label.toLowerCase().includes(t)).slice(0, 6) : []; }, [q]);
  const active = (href: string) => (href === '/admin' ? path === '/admin' : path === href || path.startsWith(href + '/'));
  const n = (k?: string) => (k && counts ? Number(counts[k]) || 0 : 0);

  return (
    <>
      <style>{'body{padding-top:3.5rem}@media(min-width:1024px){body{padding-left:15rem}}'}</style>
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:left-60">
        <button type="button" onClick={() => setOpen(true)} className="rounded-[3px] border border-slate-300 px-2.5 py-1.5 text-sm font-medium text-slate-700 lg:hidden" aria-label="Open menu">Menu</button>
        <div className="relative w-full max-w-md">
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && matches[0]) router.push(matches[0].href); if (e.key === 'Escape') setQ(''); }} placeholder="Jump to a page" aria-label="Jump to an admin page" className="w-full rounded-[3px] border border-slate-300 bg-white px-3 py-1.5 text-sm placeholder:text-slate-400 focus:border-teal-700 focus:outline-none" />
          <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-[3px] border border-slate-300 px-1.5 text-[11px] text-slate-500 sm:block">Ctrl K</kbd>
          {matches.length > 0 && (
            <ul className="absolute left-0 right-0 top-full mt-1 border border-slate-200 bg-white shadow-md">
              {matches.map((m) => <li key={m.href}><Link href={m.href} className="block px-3 py-2 text-sm text-slate-800 hover:bg-slate-50">{m.label}</Link></li>)}
            </ul>
          )}
        </div>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden text-xs text-slate-500 md:block">{done ? 'Done. Public pages will show the latest data.' : 'Changed data outside the site?'}</span>
          <button type="button" onClick={() => { bumpPublicData(); setDone(true); }} className="rounded-[3px] border border-teal-800 px-3 py-1.5 text-sm font-semibold text-teal-900 hover:bg-teal-50">Refresh site data</button>
        </div>
      </header>

      {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col overflow-y-auto bg-[#0c1a1c] px-2.5 py-4 text-sm transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <Link href="/admin" className="mb-2 flex items-center gap-2 px-2 pb-3">
          <HomeverbLogo tone="light" height={26} />
          <span className="rounded-[3px] bg-[#1b3336] px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">ADMIN</span>
        </Link>
        <nav className="flex-1">
          {GROUPS.map((g, gi) => (
            <div key={gi}>
              {g.title && <p className="px-2 pb-1 pt-4 text-[11px] font-semibold tracking-wide text-[#5d7a7c]">{g.title.toUpperCase()}</p>}
              {g.items.map((i) => {
                const c = n(i.badge);
                return (
                  <Link key={i.href} href={i.href} aria-current={active(i.href) ? 'page' : undefined} className={`flex items-center justify-between rounded-[3px] px-2 py-1.5 font-medium ${active(i.href) ? 'bg-[#17393c] text-white' : 'text-[#c4d3d4] hover:bg-[#12292c] hover:text-white'}`}>
                    {i.label}
                    {c > 0 && <span className="rounded-[3px] bg-amber-400 px-1.5 text-[11px] font-bold text-amber-950">{c}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="mt-4 border-t border-[#1b3336] px-2 pt-3 text-xs text-slate-400">
          <p className="truncate font-semibold text-white">{email}</p>
          <div className="mt-1 flex gap-3">
            <form method="POST" action="/api/auth/signout"><input type="hidden" name="redirect" value="/admin/login" /><button type="submit" className="hover:text-white">Sign out</button></form>
            <Link href="/" className="hover:text-white">View site</Link>
          </div>
        </div>
      </aside>
    </>
  );
}
