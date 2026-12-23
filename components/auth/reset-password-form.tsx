'use client';

import { useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

const input =
  'w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10';

export function ResetPasswordForm() {
  const [state, setState] = useState<'checking' | 'ready' | 'invalid' | 'done'>('checking');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    (async () => {
      // The client may already have swapped the link's code for a session; if not, do it here.
      let { data } = await supabase.auth.getSession();
      if (!data.session) {
        const code = new URLSearchParams(window.location.search).get('code');
        if (code) await supabase.auth.exchangeCodeForSession(code);
        ({ data } = await supabase.auth.getSession());
      }
      setState(data.session ? 'ready' : 'invalid');
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Use at least 8 characters.');
    if (password !== confirm) return setError('The two passwords do not match.');
    setBusy(true);
    const supabase = createSupabaseBrowserClient();
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(err.message);
    setState('done');
  }

  const card = 'rounded-xl border border-slate-200 bg-white p-8 shadow-sm text-sm text-slate-700';

  if (state === 'checking') return <div className={card}>Checking your link…</div>;
  if (state === 'invalid') {
    return (
      <div className={card}>
        <p className="font-medium text-slate-900">This link has expired or already been used</p>
        <p className="mt-2">
          Reset links work once, in the browser you asked from.{' '}
          <a href="/forgot-password" className="font-medium text-slate-900 underline underline-offset-4">Ask for a new one</a>.
        </p>
      </div>
    );
  }
  if (state === 'done') {
    return (
      <div className={card}>
        <p className="font-medium text-slate-900">Password updated</p>
        <p className="mt-2">You are signed in. <a href="/dashboard/login" className="font-medium text-slate-900 underline underline-offset-4">Continue to the agent portal</a>.</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className={`${card} space-y-4`}>
      {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">New password</label>
        <input id="password" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
      </div>
      <div>
        <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium text-slate-700">Type it again</label>
        <input id="confirm" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
      </div>
      <button type="submit" disabled={busy} className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/20 disabled:opacity-60">
        {busy ? 'Saving…' : 'Save new password'}
      </button>
    </form>
  );
}
