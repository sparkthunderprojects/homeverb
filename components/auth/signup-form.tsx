import { FormNotice } from '@/components/ui/form-notice';

const input =
  'w-full rounded-[3px] border border-slate-300 bg-white px-4 py-3.5 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10';
const label = 'mb-2 block text-sm font-semibold text-slate-900';

export function SignupForm({ error }: { error?: string }) {
  return (
    <div className="rounded-[3px] border border-slate-200 border-t-[3px] border-t-slate-900 bg-white p-6 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.45)] sm:p-9">
      {error && (
        <div className="mb-5 rounded-[3px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      <form method="POST" action="/api/auth/signup" className="space-y-5">
        <div>
          <label htmlFor="email" className={label}>Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={input} placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="password" className={label}>Password</label>
          <input id="password" name="password" type="password" required minLength={6} autoComplete="new-password" className={input} placeholder="Choose a password" />
          <p className="mt-2 text-[13px] text-slate-500">At least 6 characters.</p>
        </div>
        <FormNotice kind="signup" className="!mt-6" />
        <button
          type="submit"
          className="w-full rounded-[3px] bg-slate-900 px-4 py-3.5 text-base font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/25"
        >
          Create account
        </button>
      </form>
    </div>
  );
}
