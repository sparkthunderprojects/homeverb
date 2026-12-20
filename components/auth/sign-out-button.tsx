export function SignOutButton({ redirect }: { redirect: string }) {
  return (
    <form method="POST" action="/api/auth/signout" className="inline-block">
      <input type="hidden" name="redirect" value={redirect} />
      <button
        type="submit"
        className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-900 transition hover:bg-slate-50"
      >
        Sign out
      </button>
    </form>
  );
}
