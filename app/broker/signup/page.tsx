'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FormNotice } from '@/components/ui/form-notice';
import { AuthShell, authInput, authLabel, authButton, authError, authLink } from '@/components/pro/auth-shell';

export default function BrokerSignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setNote(''); setBusy(true);
    const r = await fetch('/api/auth/broker-signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    const j = (await r.json()) as { error?: string; confirm?: boolean; ok?: boolean };
    if (!r.ok) setErr(j.error || 'Sign up failed');
    else if (j.confirm) setNote('Check your email to confirm your address, then sign in to finish setting up your firm.');
    else router.push('/broker/setup');
    setBusy(false);
  };

  return (
    <AuthShell
      mode="signup"
      audience="brokers"
      title="Register your firm"
      subtitle="For FCA-authorised firms and their appointed representatives. You'll add your firm's details next."
      footer={<p>Already registered? <Link href="/broker/login" className={authLink}>Sign in</Link></p>}
    >
      {err && <div role="alert" className={authError}>{err}</div>}
      {note && <div role="status" className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{note}</div>}
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label htmlFor="email" className={authLabel}>Work email</label>
          <input id="email" required type="email" autoComplete="email" className={authInput} placeholder="you@yourfirm.co.uk" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className={authLabel}>Password</label>
          <input id="password" required type="password" minLength={8} autoComplete="new-password" className={authInput} placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <FormNotice kind="pro" />
        <button disabled={busy} className={authButton}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}
