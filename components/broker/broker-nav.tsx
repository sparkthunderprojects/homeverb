import Link from 'next/link';
import { HomeverbLogo } from '@/components/brand/logo';
import { SignOutButton } from '@/components/auth/sign-out-button';
import { ThemeToggle } from '@/components/agents/agent-theme';

const links = [
  { href: '/broker/today', label: 'Today' },
  { href: '/broker/leads', label: 'Leads' },
  { href: '/broker/cases', label: 'Cases' },
  { href: '/broker/referrals', label: 'Referrals' },
  { href: '/broker/calendar', label: 'Calendar' },
  { href: '/broker/appointments', label: 'Appointment list' },
  { href: '/broker/renewals', label: 'Deal end dates' },
  { href: '/broker/dashboard', label: 'Overview' },
  { href: '/broker/advisers', label: 'Advisers' },
  { href: '/broker/profile', label: 'Firm profile' },
  { href: '/broker/start', label: 'Set up' },
];

export function BrokerNav({ userEmail }: { userEmail: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-6">
          <Link href="/broker/dashboard" className="flex shrink-0 items-center gap-2">
            <HomeverbLogo height={30} />
            <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Brokers</span>
          </Link>
          <nav className="flex items-center gap-4 overflow-x-auto text-sm">
            {links.map((l) => <Link key={l.href} href={l.href} className="whitespace-nowrap font-medium text-slate-700 transition hover:text-slate-900">{l.label}</Link>)}
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <ThemeToggle />
          <span className="hidden text-sm text-slate-500 md:block">{userEmail}</span>
          <SignOutButton redirect="/broker/login" />
        </div>
      </div>
    </header>
  );
}
