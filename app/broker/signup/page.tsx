'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FormNotice } from '@/components/ui/form-notice';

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

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <form onSubmit={submit} className="w-full max-w-md space-y-3 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Join Homeverb as a mortgage broker</h1>
        <p className="text-sm text-slate-600">Get found by buyers, receive enquiries and manage them in one place. For FCA-authorised firms and their appointed representatives.</p>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        {note && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{note}</p>}
        <input required type="email" className={input} placeholder="Work email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input required type="password" minLength={8} className={input} placeholder="Password (8+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} />
        <FormNotice kind="pro" />
        <button disabled={busy} className="w-full rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Creating…' : 'Create account'}</button>
        <p className="text-center text-sm text-slate-600">Already registered? <Link href="/broker/login" className="font-semibold text-teal-700 hover:underline">Sign in</Link></p>
      </form>
    </div>
  );
}
