'use client';

import Link from 'next/link';
import { HomeverbLogo } from '@/components/brand/logo';
import { SignOutButton } from '@/components/auth/sign-out-button';
import { useEffect } from 'react';

const navLinks = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/activity', label: 'Activity' },
  { href: '/admin/articles', label: 'Articles' },
  { href: '/admin/agencies', label: 'Agencies' },
  { href: '/admin/properties', label: 'Properties' },
  { href: '/admin/feeds', label: 'Feeds' },
  { href: '/admin/brokers', label: 'Brokers' },
  { href: '/admin/broker-plans', label: 'Broker plans' },
  { href: '/admin/schools', label: 'Schools' },
  { href: '/admin/sms', label: 'SMS' },
  { href: '/admin/conveyancers', label: 'Conveyancers' },
  { href: '/admin/support', label: 'Support' },
  { href: '/admin/outreach', label: 'Outreach' },
  { href: '/admin/concierge', label: 'Concierge' },
  { href: '/admin/places', label: 'Places' },
  { href: '/admin/users', label: 'Users' },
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
            <HomeverbLogo tone="light" height={28} />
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
