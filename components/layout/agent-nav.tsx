import Link from 'next/link';
import { HomeverbLogo } from '@/components/brand/logo';
import { SignOutButton } from '@/components/auth/sign-out-button';
import { ThemeToggle } from '@/components/agents/agent-theme';

export function AgentNav({ userEmail }: { userEmail: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2">
            <HomeverbLogo height={30} />
          </Link>
          <nav className="hidden items-center gap-4 text-sm sm:flex">
            <Link href="/dashboard" className="font-medium text-slate-700 transition hover:text-slate-900">
              Overview
            </Link>
            <Link
              href="/dashboard/listings"
              className="font-medium text-slate-700 transition hover:text-slate-900"
            >
              Listings
            </Link>
            <Link href="/dashboard/enquiries" className="font-medium text-slate-700 transition hover:text-slate-900">
              Enquiries
            </Link>
            <Link href="/dashboard/team" className="font-medium text-slate-700 transition hover:text-slate-900">
              Team
            </Link>
            <Link
              href="/dashboard/feeds"
              className="font-medium text-slate-700 transition hover:text-slate-900"
            >
              Property Feed
            </Link>
            <Link href="/estate-agents" className="font-medium text-slate-700 transition hover:text-slate-900">
              Agent directory
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <span className="hidden text-sm text-slate-500 sm:block">{userEmail}</span>
          <SignOutButton redirect="/dashboard/login" />
        </div>
      </div>
    </header>
  );
}
