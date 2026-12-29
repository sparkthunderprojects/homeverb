import { AuthShell, authLink } from '@/components/pro/auth-shell';

export const metadata = { title: 'House builder sign in | Homeverb 360', robots: { index: false } };

export default function HousebuilderLoginPage() {
  return (
    <AuthShell
      audience="housebuilders"
      title="House builder sign in"
      subtitle="Your developments, plots and enquiries in one place."
      footer={
        <>
          <p className="font-semibold text-slate-900">Want early access?</p>
          <p><a href="/360/housebuilders" className={authLink}>Join the waitlist</a></p>
        </>
      }
    >
      <h2 className="text-lg font-semibold text-slate-900">Accounts are opening soon</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-slate-700">
        House builder accounts are not open yet, so there is nothing to sign in to today. Join the waitlist and we will email you as soon as your account is ready.
      </p>
      <a href="/360/housebuilders" className="mt-6 block w-full rounded-lg bg-[var(--auth-accent,#124E50)] px-4 py-3 text-center text-[15px] font-semibold text-white transition hover:opacity-90">Join the waitlist</a>
    </AuthShell>
  );
}
