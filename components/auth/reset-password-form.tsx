'use client';

import { useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { authInput, authLabel, authButton, authError, authLink } from '@/components/pro/auth-shell';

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

  const card = 'rounded-lg border border-slate-200 bg-slate-50 p-5 text-sm leading-relaxed text-slate-700';

  if (state === 'checking') return <div className={card}>Checking your link…</div>;
  if (state === 'invalid') {
    return (
      <div className={card}>
        <p className="font-semibold text-slate-900">This link has expired or already been used</p>
        <p className="mt-2">Reset links work once, in the browser you asked from. <a href="/forgot-password" className={authLink}>Ask for a new one</a>.</p>
      </div>
    );
  }
  if (state === 'done') {
    return (
      <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-sm leading-relaxed text-emerald-900">
        <p className="font-semibold">Password updated</p>
        <p className="mt-2">You are signed in. Continue to <a href="/dashboard/login" className={authLink}>the agent portal</a>, <a href="/broker/login" className={authLink}>the broker portal</a> or <a href="/account" className={authLink}>your account</a>.</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      {error && <div role="alert" className={authError}>{error}</div>}
      <div>
        <label htmlFor="password" className={authLabel}>New password</label>
        <input id="password" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={authInput} placeholder="At least 8 characters" />
      </div>
      <div>
        <label htmlFor="confirm" className={authLabel}>Type it again</label>
        <input id="confirm" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={authInput} />
      </div>
      <button type="submit" disabled={busy} className={authButton}>{busy ? 'Saving…' : 'Save new password'}</button>
    </form>
  );
}
