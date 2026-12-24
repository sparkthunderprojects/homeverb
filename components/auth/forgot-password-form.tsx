'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { authInput, authLabel, authButton, authError } from '@/components/pro/auth-shell';

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const supabase = createSupabaseBrowserClient();
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    // The same message either way, so the page does not reveal which emails have accounts.
    if (err && /rate|too many|seconds/i.test(err.message)) {
      setError('Please wait a minute before asking for another email.');
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-sm leading-relaxed text-emerald-900">
        <p className="font-semibold">Check your email</p>
        <p className="mt-2">If there is an account for {email.trim()}, we have sent a link to set a new password. Open the link in this same browser. It can take a few minutes to arrive, so check your spam folder too.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && <div role="alert" className={authError}>{error}</div>}
      <div>
        <label htmlFor="email" className={authLabel}>Email</label>
        <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={authInput} placeholder="you@example.com" />
      </div>
      <button type="submit" disabled={busy} className={authButton}>{busy ? 'Sending…' : 'Email me a reset link'}</button>
    </form>
  );
}
