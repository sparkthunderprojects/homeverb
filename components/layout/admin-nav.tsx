'use client';

import Link from 'next/link';
import { SignOutButton } from '@/components/auth/sign-out-button';
import { useEffect } from 'react';

const navLinks = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/agencies', label: 'Agencies' },
  { href: '/admin/properties', label: 'Properties' },
  { href: '/admin/feeds', label: 'Feeds' },
];

export function AdminNav({ userEmail }: { userEmail: string }) {
  useEffect(() => {
    console.log('[AdminNav] rendered with userEmail:', userEmail);
  }, [userEmail]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-700 bg-slate-900">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-6">
          <Link href="/admin" className="flex shrink-0 items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M3 12L12 4L21 12V20C21 20.5523 20.5523 21 20 21H15V14H9V21H4C3.44772 21 3 20.5523 3 20V12Z" fill="#0f172a" />
              </svg>
            </div>
            <span className="text-xl font-bold tracking-tight text-white">Homeverb</span>
            <span className="ml-1 rounded bg-slate-700 px-2 py-0.5 text-xs font-medium text-slate-300">Admin</span>
          </Link>
          <nav className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 overflow-visible text-sm">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="whitespace-nowrap font-medium text-slate-300 transition hover:text-white"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <Link
            href="/admin/settings"
            className="rounded-md border border-slate-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:border-slate-400 hover:bg-slate-800"
          >
            Settings
          </Link>
          <span className="hidden text-sm text-slate-400 sm:block">{userEmail}</span>
          <SignOutButton redirect="/admin/login" />
        </div>
      </div>
    </header>
  );
}
