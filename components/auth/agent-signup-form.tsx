import { FormNotice } from '@/components/ui/form-notice';
import { authInput, authLabel, authButton, authError } from '@/components/pro/auth-shell';

export function AgentSignupForm({ error, agency }: { error?: string; agency?: string }) {
  return (
    <div>
      {error && <div role="alert" className={authError}>{error}</div>}
      <form method="POST" action="/api/auth/dashboard-signup" className="space-y-5">
        <div>
          <label htmlFor="name" className={authLabel}>Full name</label>
          <input id="name" name="name" type="text" required autoComplete="name" className={authInput} placeholder="Jane Smith" />
        </div>
        <div>
          <label htmlFor="email" className={authLabel}>Work email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={authInput} placeholder="you@youragency.co.uk" />
        </div>
        <div>
          <label htmlFor="password" className={authLabel}>Password</label>
          <input id="password" name="password" type="password" required minLength={6} autoComplete="new-password" className={authInput} placeholder="At least 6 characters" />
        </div>
        {agency && <input type="hidden" name="agency" value={agency} />}
        <div className="hidden">
          <label htmlFor="branch_name">Branch name (optional)</label>
          <input id="branch_name" name="branch_name" type="text" className={authInput} />
        </div>
        <div>
          <label htmlFor="phone" className={authLabel}>Phone <span className="font-normal text-slate-500">(optional)</span></label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" className={authInput} placeholder="01234 567890" />
        </div>
        <FormNotice kind="pro" />
        <button type="submit" className={authButton}>Create account</button>
      </form>
    </div>
  );
}
