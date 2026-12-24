import { authInput, authLabel, authButton, authError } from '@/components/pro/auth-shell';

export function AgentLoginForm({ error, redirectPath }: { error?: string; redirectPath?: string }) {
  return (
    <div>
      {error && <div role="alert" className={authError}>{error}</div>}
      <form method="POST" action="/api/auth/dashboard-login" className="space-y-5">
        {redirectPath && <input type="hidden" name="redirect" value={redirectPath} />}
        <div>
          <label htmlFor="email" className={authLabel}>Work email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={authInput} placeholder="you@youragency.co.uk" />
        </div>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label htmlFor="password" className="text-sm font-medium text-slate-800">Password</label>
            <a href="/forgot-password" className="text-sm text-slate-600 underline underline-offset-4 hover:text-slate-900">Forgot password?</a>
          </div>
          <input id="password" name="password" type="password" required autoComplete="current-password" className={authInput} />
        </div>
        <button type="submit" className={authButton}>Sign in</button>
      </form>
    </div>
  );
}
