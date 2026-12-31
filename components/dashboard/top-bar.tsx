'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GROUPS } from '@/components/dashboard/sidebar';
import { LookToggle, ThemeToggle } from '@/components/agents/agent-theme';
import { SignOutButton } from '@/components/auth/sign-out-button';

const ALL = GROUPS.flatMap((g) => g.items);

export function AgentTopBar({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const path = usePathname();
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { setQ(''); }, [path]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  const matches = useMemo(() => { const t = q.trim().toLowerCase(); return t ? ALL.filter((i) => i.label.toLowerCase().includes(t)).slice(0, 6) : []; }, [q]);
  return (
    <header className="sticky top-0 z-30 border-b bg-white/90 backdrop-blur ag-rule">
      <div className="flex h-14 items-center gap-3 px-4 text-sm sm:px-6 lg:px-10">
        <div className="relative w-full max-w-md">
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && matches[0]) router.push(matches[0].href); if (e.key === 'Escape') setQ(''); }} placeholder="Jump to a page" aria-label="Jump to a page" className="w-full rounded-[3px] border border-slate-300 bg-white px-3 py-1.5 text-sm placeholder:text-slate-400 focus:border-teal-700 focus:outline-none" />
          <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-[3px] border border-slate-300 px-1.5 text-[11px] text-slate-500 sm:block">Ctrl K</kbd>
          {matches.length > 0 && (
            <ul className="absolute left-0 right-0 top-full mt-1 border border-slate-200 bg-white shadow-md">
              {matches.map((m) => <li key={m.href}><Link href={m.href} className="block px-3 py-2 text-sm text-slate-800 hover:bg-slate-50">{m.label}</Link></li>)}
            </ul>
          )}
        </div>
        <div className="ml-auto flex items-center gap-4">
          <Link href="/dashboard/control" className="hidden text-slate-600 underline-offset-4 hover:underline sm:block">All tools</Link>
          <Link href="/360/help" className="hidden text-slate-600 underline-offset-4 hover:underline sm:block">Help</Link>
          <Link href="/dashboard/listings/new" className="ag-btn px-3 py-1.5">New listing</Link>
          <LookToggle />
          <ThemeToggle />
          <span className="hidden text-slate-500 xl:block">{userEmail}</span>
          <SignOutButton redirect="/dashboard/login" />
        </div>
      </div>
    </header>
  );
}
