export function AdminLoginForm({
  error,
  redirectPath,
}: {
  error?: string;
  redirectPath?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/80 p-8 shadow-lg backdrop-blur">
      {error && (
        <div className="mb-4 rounded-lg bg-red-900/50 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}
      <form
        method="POST"
        action="/api/auth/admin-login"
        className="space-y-4"
      >
        {redirectPath && (
          <input type="hidden" name="redirect" value={redirectPath} />
        )}
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-medium text-slate-300"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="w-full rounded-lg border border-slate-600 bg-slate-900/50 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-400/20"
            placeholder="admin@homeverb.com"
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-sm font-medium text-slate-300"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="w-full rounded-lg border border-slate-600 bg-slate-900/50 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-400/20"
            placeholder="••••••••"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-slate-900 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-white/20"
        >
          Sign in to admin portal
        </button>
      </form>
    </div>
  );
}
